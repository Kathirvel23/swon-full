import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { setActiveMessages } from './active';
import { hi } from './hi';
import { en } from './strings';
import { ta } from './ta';

/**
 * Runtime localization (UI_PLANNING / ADR-023).
 *
 * The English object stays the single source of truth. Tamil and Hindi are typed
 * against its *widened* shape (`Messages`), so a missing/renamed key is a compile
 * error instead of a silent English leak. At runtime each locale is merged over
 * English once, so a partially translated locale always renders real copy — never
 * a raw key, never a crash.
 *
 * No new dependency: device language comes from Hermes' built-in `Intl`, and the
 * preference is stored with the already-installed `expo-secure-store` under its
 * own key (it never touches the token keys).
 */

/** Literal types from `as const` are widened so another locale can supply its own text. */
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends readonly (infer U)[]
        ? readonly Widen<U>[]
        : T extends (...args: infer A) => infer R
          ? (...args: A) => R
          : T extends object
            ? { [K in keyof T]: Widen<T[K]> }
            : T;

/** Forward reference to avoid circular dependency with `en` which imports `Messages`. */
type EnShape = typeof import('./strings').en;

/** Widened shape of the English locale — all string literals widened to `string`. */
export type Messages = Widen<EnShape>;
export type Locale = 'en' | 'ta' | 'hi';

/** Dedicated key — must never collide with `wb.access_token` / `wb.refresh_token`. */
export const LOCALE_STORAGE_KEY = 'wb.locale';

/** Language names are shown in their own script, so they are not translated. */
export const LOCALES: readonly { code: Locale; label: string; english: string }[] = [
  { code: 'en', label: 'English', english: 'English' },
  { code: 'ta', label: 'தமிழ்', english: 'Tamil' },
  { code: 'hi', label: 'हिन्दी', english: 'Hindi' },
];

export const DEFAULT_LOCALE: Locale = 'en';

const RESOURCES = { en, ta, hi } as const;

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'ta' || value === 'hi';
}

/** `ta-IN`, `ta_Latn_IN` → `ta`; `hi-IN` → `hi`; anything unsupported → `en`. */
export function normalizeLocale(tag?: string | null): Locale {
  if (!tag) return DEFAULT_LOCALE;
  const base = tag.toLowerCase().split(/[-_]/)[0];
  return base === 'ta' || base === 'hi' ? base : DEFAULT_LOCALE;
}

/**
 * Device preference via the runtime's built-in Intl (Hermes on RN 0.86), so no
 * extra package is needed. Any failure (or an unsupported language) → English.
 */
export function deviceLocale(): Locale {
  try {
    const tag = Intl.DateTimeFormat().resolvedOptions().locale;
    return normalizeLocale(tag);
  } catch {
    return DEFAULT_LOCALE;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Merge a locale over English. Objects recurse; strings/functions/arrays are
 * replaced only when the locale actually provides them. This is what guarantees
 * "missing key → English copy" instead of `key.path` or a crash.
 */
function mergeMessages<T>(base: T, override: unknown): T {
  if (override == null) return base;
  if (isPlainObject(base) && isPlainObject(override)) {
    const out: Record<string, unknown> = { ...base };
    for (const key of Object.keys(override)) {
      out[key] = mergeMessages((base as Record<string, unknown>)[key], override[key]);
    }
    return out as T;
  }
  if (Array.isArray(base)) return (Array.isArray(override) ? override : base) as T;
  if (typeof base === 'function') return (typeof override === 'function' ? override : base) as T;
  return (override ?? base) as T;
}

/** One merge per locale, reused for every render (never per component render). */
const mergedCache = new Map<Locale, Messages>();

export function messagesFor(locale: Locale): Messages {
  const cached = mergedCache.get(locale);
  if (cached) return cached;
  const merged =
    locale === DEFAULT_LOCALE
      ? (en as unknown as Messages)
      : mergeMessages(en as unknown as Messages, RESOURCES[locale]);
  mergedCache.set(locale, merged);
  return merged;
}

function publish(locale: Locale) {
  setActiveMessages(messagesFor(locale) as unknown as typeof en);
}

/** Raw resources, for parity tests only (unmerged). */
export const RAW_RESOURCES = RESOURCES;

interface LocaleContextValue {
  locale: Locale;
  /** Merged messages for the active locale. */
  t: Messages;
  setLocale: (next: Locale) => void;
  /** False until the stored preference has been read (avoids a wrong-language flash). */
  ready: boolean;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      let next: Locale = deviceLocale();
      try {
        const stored = await SecureStore.getItemAsync(LOCALE_STORAGE_KEY);
        // Only trust an explicitly supported stored value; anything else keeps the
        // device-derived choice. A read failure must never block startup.
        if (isLocale(stored)) next = stored;
      } catch {
        // keep the device-derived locale
      }
      if (alive) {
        publish(next);
        setLocaleState(next);
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const setLocale = useCallback((next: Locale) => {
    publish(next);
    setLocaleState(next);
    // A failed write must not crash or revert the in-memory choice.
    void SecureStore.setItemAsync(LOCALE_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, t: messagesFor(locale), setLocale, ready }),
    [locale, setLocale, ready],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/**
 * `const { t, locale, setLocale } = useT();`
 * `t` has the same shape as the old `en` import, so migration is mechanical.
 */
export function useT(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useT() must be used inside <LocaleProvider>');
  }
  return ctx;
}

export { activeMessages } from './active';
