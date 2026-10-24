import { describe, expect, it } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import {
  assertAllocationInvariant,
  formatRateBp,
  parseCommissionPolicy,
  resolveCommissionPolicy,
  splitGross,
} from '../commission.js';

describe('commission policy', () => {
  it('parses a valid policy', () => {
    expect(parseCommissionPolicy({ rateBp: 500, effectiveFrom: '2026-01-01T00:00:00.000Z' })).toEqual({
      rateBp: 500,
      effectiveFrom: '2026-01-01T00:00:00.000Z',
    });
  });

  it.each([{ rateBp: -1 }, { rateBp: 10_001 }, { rateBp: 5.5 }, { rateBp: '500' }])(
    'rejects an invalid rate: %j',
    (bad) => {
      expect(() => parseCommissionPolicy({ ...bad, effectiveFrom: '2026-01-01T00:00:00.000Z' })).toThrow(ApiError);
    },
  );

  it('rejects a non-ISO effectiveFrom', () => {
    expect(() => parseCommissionPolicy({ rateBp: 500, effectiveFrom: 'tomorrow' })).toThrow(ApiError);
  });

  it('resolves a past-dated policy and carries the config version', () => {
    const r = resolveCommissionPolicy(
      { rateBp: 1_000, effectiveFrom: '2026-01-01T00:00:00.000Z' },
      7,
      new Date('2026-06-01T00:00:00.000Z'),
    );
    expect(r.rateBp).toBe(1_000);
    expect(r.policyVersion).toBe(7);
  });

  it('refuses a future-dated policy (no history table in Phase 1)', () => {
    expect(() =>
      resolveCommissionPolicy(
        { rateBp: 500, effectiveFrom: '2026-12-01T00:00:00.000Z' },
        1,
        new Date('2026-06-01T00:00:00.000Z'),
      ),
    ).toThrow(ApiError);
  });

  it('fails closed when no policy is configured', () => {
    expect(() => resolveCommissionPolicy(null, 0)).toThrow(ApiError);
  });
});

describe('splitGross — half-up integer rounding', () => {
  it('splits ₹1,000 at 5% into ₹50 / ₹950', () => {
    expect(splitGross(100_000n, 500)).toEqual({
      grossPaise: 100_000n,
      commissionPaise: 5_000n,
      netPaise: 95_000n,
    });
  });

  it('rounds half up: 99,999 paise at 5% → 5,000 / 94,999', () => {
    expect(splitGross(99_999n, 500)).toEqual({
      grossPaise: 99_999n,
      commissionPaise: 5_000n,
      netPaise: 94_999n,
    });
  });

  it('rounds exactly .5 up (1 paise at 50%)', () => {
    expect(splitGross(1n, 5_000)).toEqual({
      grossPaise: 1n,
      commissionPaise: 1n,
      netPaise: 0n,
    });
  });

  it('handles 0% and 100%', () => {
    expect(splitGross(10_000n, 0)).toEqual({ grossPaise: 10_000n, commissionPaise: 0n, netPaise: 10_000n });
    expect(splitGross(10_000n, 10_000)).toEqual({ grossPaise: 10_000n, commissionPaise: 10_000n, netPaise: 0n });
  });

  it('returns zeros for zero gross', () => {
    expect(splitGross(0n, 500)).toEqual({ grossPaise: 0n, commissionPaise: 0n, netPaise: 0n });
  });

  it('rejects negative gross and out-of-range rates', () => {
    expect(() => splitGross(-1n, 500)).toThrow(ApiError);
    expect(() => splitGross(100n, -1)).toThrow(ApiError);
    expect(() => splitGross(100n, 10_001)).toThrow(ApiError);
  });
});

describe('allocation invariant', () => {
  it('accepts allocations where net + commission = gross', () => {
    const totals = assertAllocationInvariant([
      { grossPaise: 100_000n, commissionPaise: 5_000n, netPaise: 95_000n },
      { grossPaise: 50_000n, commissionPaise: 2_500n, netPaise: 47_500n },
    ]);
    expect(totals).toEqual({ grossPaise: 150_000n, commissionPaise: 7_500n, netPaise: 142_500n });
  });

  it('rejects an inconsistent row', () => {
    expect(() =>
      assertAllocationInvariant([{ grossPaise: 100n, commissionPaise: 5n, netPaise: 94n }]),
    ).toThrow(ApiError);
  });

  it('rejects a total that does not match the collection amount', () => {
    expect(() =>
      assertAllocationInvariant([{ grossPaise: 100n, commissionPaise: 5n, netPaise: 95n }], 99n),
    ).toThrow(ApiError);
  });
});

describe('display helper', () => {
  it('formats basis points as a percentage', () => {
    expect(formatRateBp(500)).toBe('5.00');
    expect(formatRateBp(1_250)).toBe('12.50');
  });
});
