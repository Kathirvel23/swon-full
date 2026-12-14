import { onboardInputSchema } from '@workbridge/contracts';
import { describe, expect, it } from 'vitest';

import { parseAdultDateOfBirth } from '../profiles.service.js';

/**
 * Worker sign-up collects a date of birth and the SERVER enforces 18+.
 * The phone checks first for speed; this is the gate. Dates are compared in
 * Asia/Kolkata and stored as a DATE, so no birthday can shift a day.
 */

/** Today in IST, as calendar parts (the server's reference date). */
function istToday(): { y: number; m: number; d: number } {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return { y: ist.getUTCFullYear(), m: ist.getUTCMonth() + 1, d: ist.getUTCDate() };
}

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

describe('parseAdultDateOfBirth', () => {
  const today = istToday();
  const adultDob = ymd(today.y - 18, today.m, today.d); // 18 today
  const childDob = ymd(today.y - 17, today.m, today.d); // 18 only next year

  it('accepts someone who turns 18 today', () => {
    const parsed = parseAdultDateOfBirth(adultDob);
    expect(parsed.toISOString().slice(0, 10)).toBe(adultDob); // stored, not shifted
  });

  it('accepts an older worker', () => {
    expect(() => parseAdultDateOfBirth('1990-06-15')).not.toThrow();
  });

  it('refuses an under-18 date with VALIDATION_FAILED', () => {
    try {
      parseAdultDateOfBirth(childDob);
      throw new Error('expected a rejection');
    } catch (error) {
      expect((error as { code?: string }).code).toBe('VALIDATION_FAILED');
    }
  });

  it('refuses impossible and future dates', () => {
    expect(() => parseAdultDateOfBirth('2001-02-30')).toThrow();
    expect(() => parseAdultDateOfBirth(ymd(today.y + 1, 1, 1))).toThrow();
  });
});

describe('onboardInputSchema — worker sign-up payload', () => {
  const base = { role: 'worker' as const, fullName: 'Asha R' };

  it('accepts dateOfBirth and an optional email', () => {
    expect(onboardInputSchema.safeParse({ ...base, dateOfBirth: '1995-04-12' }).success).toBe(true);
    expect(onboardInputSchema.safeParse({ ...base, email: 'asha@example.com' }).success).toBe(true);
  });

  it('keeps both optional so profiles created before the fields still onboard', () => {
    expect(onboardInputSchema.safeParse(base).success).toBe(true);
  });

  it('rejects a non-ISO date and a malformed email', () => {
    expect(onboardInputSchema.safeParse({ ...base, dateOfBirth: '12/04/1995' }).success).toBe(false);
    expect(onboardInputSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false);
  });
});
