/**
 * IST wall-clock helpers — the single source of truth for "what day is it".
 *
 * Every V1 job is in Asia/Kolkata, and the whole attendance/pay chain keys off
 * the IST work date. Computing a date from `new Date().toISOString()` yields the
 * UTC date, which disagrees with IST between 00:00 and 05:30 IST — an event
 * manager marking attendance at 5 am was told "That date is not a work day for
 * this event" (defect fixed 2026-10-23, see Documentation/RELEASE-FIX-AUDIT).
 *
 * Callers should always ask these helpers, never the raw clock.
 */
export const IST_OFFSET_MINUTES = 330;

/** Current time shifted onto the IST wall clock (read it with getUTC*). */
export function istNow(): Date {
  return new Date(Date.now() + IST_OFFSET_MINUTES * 60_000);
}

/** ISO date (YYYY-MM-DD) of the current IST day. */
export function todayIst(): string {
  return istNow().toISOString().slice(0, 10);
}

/** Minutes from midnight on the IST wall clock (0–1439). */
export function minutesOfDayIst(): number {
  const ist = istNow();
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

/** ISO date (YYYY-MM-DD) of a stored date value. */
export function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}
