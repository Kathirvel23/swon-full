/**
 * Display formatting for money and dates — ONE implementation for the app.
 *
 * Phase 2 consolidation. Before this file there were eight `rupees()` copies in
 * screen files, split across two behaviours: three rounded to whole rupees and
 * three printed whatever `paise / 100` produced (`₹450.5`, `₹451`). The same
 * earning could therefore read differently on two screens.
 *
 * APPROVED RULE (owner decision, Phase 2):
 *   - the stored unit is **paise**, and paise are preserved when they exist
 *   - no unnecessary decimal zeros: 45000 → `₹450`, 45050 → `₹450.50`
 *   - Indian digit grouping: 12500000 → `₹1,25,000`
 *
 * FINANCIAL SAFETY: this is a DISPLAY function only. It never mutates a value,
 * never feeds a calculation, and never divides by 100 in floating point — the
 * rupee/paise split is integer arithmetic (`%` and subtraction), so no float
 * drift can enter a figure that a worker or host reads off the screen.
 *
 * INVALID INPUT → `—` (em dash). Not `₹0` (which would claim a real zero) and
 * not `NaN` (which is what the old copies printed). A missing figure should look
 * missing.
 */

/** Shown when a value cannot be formatted — a figure we do not have. */
export const INVALID_MONEY = '—';

/** The rupee sign, exported so call sites never retype the character. */
export const RUPEE = '₹';

/**
 * Format an integer **paise** amount for display.
 *
 * @param paise money in paise (the API/DB unit). `null`/`undefined`/non-finite
 *              values render `—`; a fractional paise value is rounded to the
 *              nearest paise (the storage unit) for display only.
 */
export function rupees(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return INVALID_MONEY;
  if (typeof paise !== 'number' || !Number.isFinite(paise)) return INVALID_MONEY;

  // Whole paise. Rounding here is display-only and cannot touch stored money.
  const minor = Math.round(paise);
  const negative = minor < 0;
  const abs = Math.abs(minor);

  // Integer split — deliberately no `abs / 100`, so no float drift is possible.
  const minorUnits = abs % 100;
  const whole = (abs - minorUnits) / 100;

  const grouped = whole.toLocaleString('en-IN');
  const decimals = minorUnits === 0 ? '' : `.${String(minorUnits).padStart(2, '0')}`;

  return `${negative ? '-' : ''}${RUPEE}${grouped}${decimals}`;
}

/**
 * True when a value can be shown as money. Screens use it to decide between a
 * figure and their own empty state, instead of printing a dash mid-sentence.
 */
export function hasMoney(paise: number | null | undefined): paise is number {
  return typeof paise === 'number' && Number.isFinite(paise);
}

/**
 * `2026-11-02` → `02 Nov`. Parsed as LOCAL time on purpose: a bare `YYYY-MM-DD`
 * goes through `new Date()` as UTC, which lands on the previous day in IST.
 */
export function formatDayLabel(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}
