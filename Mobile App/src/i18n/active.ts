import { en } from './strings';

/**
 * Live copy for call sites that still read `en.*` outside a hook.
 * `LocaleProvider` updates this before notifying subscribers. Screens must
 * call `useT()` so they re-render when the language changes.
 */
type LiveMessages = typeof en;

let current: LiveMessages = en;

export function setActiveMessages(next: LiveMessages) {
  current = next;
}

export function getActiveMessages(): LiveMessages {
  return current;
}

export const activeMessages: LiveMessages = new Proxy(en, {
  get(_target, prop, receiver) {
    if (prop === 'then') return undefined;
    const value = Reflect.get(current, prop, receiver);
    return value;
  },
});
