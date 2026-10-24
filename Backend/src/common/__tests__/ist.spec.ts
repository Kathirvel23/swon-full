import { afterEach, describe, expect, it, vi } from 'vitest';

import { IST_OFFSET_MINUTES, istNow, minutesOfDayIst, todayIst } from '../ist.js';

/**
 * The IST boundary is a product rule, not a formatting detail: between 00:00 and
 * 05:30 IST the UTC date is still yesterday. Computing "today" from
 * `new Date().toISOString()` refused early-morning attendance marking before
 * 2026-10-23 (see Documentation/RELEASE-FIX-AUDIT F-17).
 */
const at = (iso: string) => vi.setSystemTime(new Date(iso));

afterEach(() => {
  vi.useRealTimers();
});

describe('IST wall-clock helpers', () => {
  it('uses the +05:30 offset', () => {
    expect(IST_OFFSET_MINUTES).toBe(330);
  });

  it('reports the NEXT IST day while UTC is still on the previous one', () => {
    vi.useFakeTimers();
    at('2026-10-23T20:16:00.000Z'); // = 2026-10-24 01:46 IST
    expect(todayIst()).toBe('2026-10-24');
    expect(new Date().toISOString().slice(0, 10)).toBe('2026-10-23'); // the trap
  });

  it('agrees with the UTC date in the middle of the IST day', () => {
    vi.useFakeTimers();
    at('2026-10-24T06:30:00.000Z'); // = 12:00 IST
    expect(todayIst()).toBe('2026-10-24');
  });

  it('computes minutes-from-midnight on the IST clock', () => {
    vi.useFakeTimers();
    at('2026-10-23T20:16:00.000Z'); // 01:46 IST
    expect(minutesOfDayIst()).toBe(106);
    at('2026-10-24T05:59:00.000Z'); // 11:29 IST
    expect(minutesOfDayIst()).toBe(689);
  });

  it('istNow() carries the shifted wall clock', () => {
    vi.useFakeTimers();
    at('2026-10-23T20:16:00.000Z');
    expect(istNow().toISOString()).toBe('2026-10-24T01:46:00.000Z');
  });
});
