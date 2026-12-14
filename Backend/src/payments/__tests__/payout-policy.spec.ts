import { describe, expect, it } from 'vitest';

import {
  PAYOUT_MAX_ATTEMPTS,
  checkPayoutLimits,
  payoutBackoffMs,
  payoutGate,
  payoutIdempotencyKey,
  refundIdempotencyKey,
  isAmbiguousPayout,
} from '../payout-policy.js';

/**
 * P0-1 / P0-4: the decisions that keep money from moving twice are pure
 * functions, so they are proven here without a database or a provider.
 */
describe('payout idempotency keys', () => {
  it('derives one stable key from the entity id — a retry cannot invent a new one', () => {
    expect(payoutIdempotencyKey('pay_abc')).toBe('po_pay_abc');
    expect(payoutIdempotencyKey('pay_abc')).toBe(payoutIdempotencyKey('pay_abc'));
    expect(payoutIdempotencyKey('pay_abc')).not.toBe(payoutIdempotencyKey('pay_xyz'));
  });

  it('derives one stable refund key per collection', () => {
    expect(refundIdempotencyKey('txn_1')).toBe('rf_txn_1');
    expect(refundIdempotencyKey('txn_1')).not.toBe(refundIdempotencyKey('txn_2'));
  });

  it('treats only PROCESSING as an ambiguous provider outcome', () => {
    expect(isAmbiguousPayout('PROCESSING')).toBe(true);
    expect(isAmbiguousPayout('PAID')).toBe(false);
    expect(isAmbiguousPayout('FAILED')).toBe(false);
  });
});

describe('payout retry schedule', () => {
  it('backs off exponentially and never exceeds 15 minutes', () => {
    expect(payoutBackoffMs(1)).toBe(30_000);
    expect(payoutBackoffMs(2)).toBe(60_000);
    expect(payoutBackoffMs(3)).toBe(120_000);
    expect(payoutBackoffMs(99)).toBe(15 * 60_000);
  });

  it('is bounded by an attempt cap', () => {
    expect(PAYOUT_MAX_ATTEMPTS).toBeGreaterThan(1);
    expect(PAYOUT_MAX_ATTEMPTS).toBeLessThanOrEqual(10);
  });
});

describe('payout limits (integer paise)', () => {
  const base = { dayTotalPaise: 0n, maxPayoutPaise: 5_000_000n, dailyMaxPaise: 20_000_000n };

  it('allows an amount inside both caps', () => {
    expect(checkPayoutLimits({ ...base, amountPaise: 900_00n })).toEqual({ ok: true });
  });

  it('refuses a non-positive amount', () => {
    const verdict = checkPayoutLimits({ ...base, amountPaise: 0n });
    expect(verdict.ok).toBe(false);
    expect(verdict.ok === false && verdict.code).toBe('AMOUNT_INVALID');
  });

  it('refuses a single payout above the per-payout cap', () => {
    const verdict = checkPayoutLimits({ ...base, amountPaise: 5_000_001n });
    expect(verdict.ok === false && verdict.code).toBe('PER_PAYOUT_LIMIT');
  });

  it('refuses a payout that would breach the daily cap, including exactly-at-cap', () => {
    const atCap = checkPayoutLimits({
      ...base,
      amountPaise: 1_000_000n,
      dayTotalPaise: 19_000_000n,
    });
    expect(atCap.ok).toBe(true); // 20,000,000 is the inclusive maximum
    const overCap = checkPayoutLimits({
      ...base,
      amountPaise: 1_000_001n,
      dayTotalPaise: 19_000_000n,
    });
    expect(overCap.ok === false && overCap.code).toBe('DAILY_LIMIT');
  });
});

describe('payout kill switch', () => {
  it('runs only when the env flag, the admin pause and the provider all agree', () => {
    expect(payoutGate({ envEnabled: true, paused: false, providerAvailable: true })).toBe('RUN');
  });

  it('defaults to stopped when the env flag is missing or false', () => {
    expect(payoutGate({ envEnabled: false, paused: false, providerAvailable: true })).toBe('PAUSED');
  });

  it('lets a runtime pause stop payouts on its own', () => {
    expect(payoutGate({ envEnabled: true, paused: true, providerAvailable: true })).toBe('PAUSED');
  });

  it('reports a switched-off provider separately from a pause', () => {
    expect(payoutGate({ envEnabled: true, paused: false, providerAvailable: false })).toBe(
      'PROVIDER_OFF',
    );
  });
});
