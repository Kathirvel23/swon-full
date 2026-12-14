/**
 * Date-of-birth maths for the worker sign-up screen.
 *
 * A birth date is a CALENDAR date, not an instant: it is carried everywhere as
 * "YYYY-MM-DD" and every comparison is made from date PARTS. Converting a local
 * midnight to UTC (`toISOString().slice(0,10)`) is what shifts a date by a day
 * for anyone east of Greenwich — Tamil Nadu is UTC+05:30, so never do it.
 *
 * The server repeats this rule (Backend/src/profiles/profiles.service.ts) in
 * Asia/Kolkata terms; this copy only keeps the phone from submitting a date the
 * API would reject.
 */

/** Minimum age to take work on the platform. */
export const MIN_WORK_AGE_YEARS = 18;

/** Oldest date of birth the picker offers — a sanity ceiling, not a rule. */
export const MAX_AGE_YEARS = 70;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** Days in a 1-based month (`month` = 1..12). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Compose the wire format from parts (parts are the padded strings the picker holds). */
export function ymd(day: string, month: string, year: string): string {
  if (!day || !month || !year) return '';
  return `${year}-${month}-${day}`;
}

/** Split "YYYY-MM-DD" back into picker parts; blanks for anything malformed. */
export function splitYmd(value: string | null | undefined): { day: string; month: string; year: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return { day: '', month: '', year: '' };
  return { year: match[1], month: match[2], day: match[3] };
}

/**
 * Whole years between a date of birth and `now` (defaults to today).
 * Returns null when the value is not a real calendar date.
 */
export function ageOn(dob: string, now: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;

  let age = now.getFullYear() - year;
  const beforeBirthday =
    now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day);
  if (beforeBirthday) age -= 1;
  return age;
}

/** True only for a real calendar date that is 18+ years old today. */
export function isAdult(dob: string, now: Date = new Date()): boolean {
  const age = ageOn(dob, now);
  return age != null && age >= MIN_WORK_AGE_YEARS;
}

/** Year options for the picker: 18-year-olds at the top, MAX_AGE at the bottom. */
export function yearOptions(now: Date = new Date()): { value: string; label: string }[] {
  const thisYear = now.getFullYear();
  const newest = thisYear - MIN_WORK_AGE_YEARS;
  const oldest = thisYear - MAX_AGE_YEARS;
  const out: { value: string; label: string }[] = [];
  for (let y = newest; y >= oldest; y -= 1) out.push({ value: String(y), label: String(y) });
  return out;
}

/** Month options 01..12 (numeric so no locale can reorder them). */
export function monthOptions(): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (let m = 1; m <= 12; m += 1) out.push({ value: pad2(m), label: pad2(m) });
  return out;
}

/** Day options 01..N, clamped to the month actually chosen. */
export function dayOptions(month: string, year: string, now: Date = new Date()): { value: string; label: string }[] {
  const m = Number(month) || 1;
  const y = Number(year) || now.getFullYear();
  const total = daysInMonth(y, m);
  const out: { value: string; label: string }[] = [];
  for (let d = 1; d <= total; d += 1) out.push({ value: pad2(d), label: pad2(d) });
  return out;
}
