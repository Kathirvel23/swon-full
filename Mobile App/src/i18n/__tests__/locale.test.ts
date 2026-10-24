import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_STORAGE_KEY,
  RAW_RESOURCES,
  deviceLocale,
  isLocale,
  messagesFor,
  normalizeLocale,
} from '../index';
import { en } from '../strings';

/**
 * Localization guarantees (no UI):
 *  - Tamil and Hindi mirror every English key with the same value *kind*
 *    (string / function / array), so nothing silently falls back to English
 *    and no call site receives the wrong type.
 *  - Locale normalization + fallback behave as specified.
 *  - The preference key can never collide with the auth token keys.
 */

type Kind = 'string' | 'number' | 'boolean' | 'function' | 'array' | 'object';

/** Flatten an object to `dotted.path -> kind`. */
function shape(value: unknown, prefix = '', out = new Map<string, Kind>()): Map<string, Kind> {
  if (Array.isArray(value)) {
    out.set(prefix, 'array');
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      shape(child, prefix === '' ? key : `${prefix}.${key}`, out);
    }
    return out;
  }
  out.set(prefix, typeof value as Kind);
  return out;
}

describe('translation resources', () => {
  const english = shape(en);

  it('covers a non-trivial number of keys (guards against an empty/renamed resource)', () => {
    expect(english.size).toBeGreaterThan(400);
  });

  it.each(['ta', 'hi'] as const)('%s mirrors every English key with the same value kind', (locale) => {
    const target = shape(RAW_RESOURCES[locale]);
    const missing = [...english.keys()].filter((key) => !target.has(key));
    const extra = [...target.keys()].filter((key) => !english.has(key));
    const kindMismatch = [...english.keys()]
      .filter((key) => target.has(key) && target.get(key) !== english.get(key))
      .map((key) => `${key}: en=${english.get(key)} ${locale}=${target.get(key)}`);

    expect({ missing, extra, kindMismatch }).toEqual({
      missing: [],
      extra: [],
      kindMismatch: [],
    });
  });

  it('interpolating functions keep the same arity in every locale', () => {
    for (const locale of ['ta', 'hi'] as const) {
      for (const [key, kind] of english) {
        if (kind !== 'function') continue;
        const base = key.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], en);
        const other = key
          .split('.')
          .reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], RAW_RESOURCES[locale]);
        expect({ key, locale, arity: (other as (...a: unknown[]) => unknown).length }).toEqual({
          key,
          locale,
          arity: (base as (...a: unknown[]) => unknown).length,
        });
      }
    }
  });

  it('produces merged messages for each locale with English as the base shape', () => {
    for (const { code } of LOCALES) {
      const merged = messagesFor(code);
      expect(Object.keys(merged).sort()).toEqual(Object.keys(en).sort());
      expect(merged.common.appName).toBe('SWON'); // brand never translated
    }
  });

  it('actually applies the translation (not just English under another name)', () => {
    expect(messagesFor('ta').common.logout).not.toBe(en.common.logout);
    expect(messagesFor('hi').common.logout).not.toBe(en.common.logout);
    expect(messagesFor('en').common.logout).toBe(en.common.logout);
  });
});

describe('locale resolution', () => {
  it('normalizes supported regional variants', () => {
    expect(normalizeLocale('ta-IN')).toBe('ta');
    expect(normalizeLocale('ta_Latn_IN')).toBe('ta');
    expect(normalizeLocale('hi-IN')).toBe('hi');
    expect(normalizeLocale('en-GB')).toBe('en');
  });

  it('falls back to English for unsupported or missing values', () => {
    expect(normalizeLocale('fr-FR')).toBe(DEFAULT_LOCALE);
    expect(normalizeLocale('')).toBe(DEFAULT_LOCALE);
    expect(normalizeLocale(null)).toBe(DEFAULT_LOCALE);
    expect(normalizeLocale(undefined)).toBe(DEFAULT_LOCALE);
  });

  it('validates stored values strictly', () => {
    expect(isLocale('ta')).toBe(true);
    expect(isLocale('hi')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('')).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(42)).toBe(false);
  });

  it('resolves the device language to a supported locale', () => {
    expect(['en', 'ta', 'hi']).toContain(deviceLocale());
  });
});

describe('preference storage key', () => {
  it('is dedicated and cannot overwrite auth tokens', () => {
    expect(LOCALE_STORAGE_KEY).toBe('wb.locale');
    expect(LOCALE_STORAGE_KEY).not.toBe('wb.access_token');
    expect(LOCALE_STORAGE_KEY).not.toBe('wb.refresh_token');
  });
});
