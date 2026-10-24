import { useEffect } from 'react';

/** How long a search box must settle before the list request fires. */
export const DEBOUNCE_MS = 300;

/**
 * Like useEffect, but the effect only runs once `deps` have been stable for
 * `ms` (default 300). Each dep change resets the timer, and the cleanup
 * cancels any pending run on unmount — so a burst of typing triggers exactly
 * one request instead of one per keystroke. Plain setTimeout, no extra deps.
 */
export function useDebouncedEffect(
  effect: () => void,
  deps: readonly unknown[],
  ms: number = DEBOUNCE_MS,
): void {
  useEffect(() => {
    const timer = window.setTimeout(effect, ms);
    return () => window.clearTimeout(timer);
    // Intentionally keyed on `deps` only — the caller lists exactly what the
    // request reads, same contract as useEffect.
  }, deps);
}
