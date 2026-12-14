import { formatDayLabel, hasMoney, INVALID_MONEY, rupees, RUPEE } from '../format';

/**
 * Money display rules (Phase 2). Runs without a device, so the "preserve paise,
 * drop pointless zeros, never round a real amount" rule stays verified.
 *
 * Every expectation below is a real paise amount from the app's API contract
 * (`amountPaise`, `netPaise`, `adjustmentPaise`, …), not an invented sample.
 */

describe('rupees — whole rupee amounts', () => {
  it('drops the decimals when there are no paise', () => {
    expect(rupees(45000)).toBe(`${RUPEE}450`);
    expect(rupees(125000)).toBe(`${RUPEE}1,250`);
  });

  it('formats zero as a real zero, not a dash', () => {
    expect(rupees(0)).toBe(`${RUPEE}0`);
  });

  it('uses Indian digit grouping, not thousands grouping', () => {
    expect(rupees(12500000)).toBe(`${RUPEE}1,25,000`);
    expect(rupees(100000000000)).toBe(`${RUPEE}1,00,00,00,000`); // ₹100 crore
  });
});

describe('rupees — amounts with paise', () => {
  it('keeps two decimal places when paise exist', () => {
    expect(rupees(45050)).toBe(`${RUPEE}450.50`);
    expect(rupees(45125)).toBe(`${RUPEE}451.25`);
    expect(rupees(125075)).toBe(`${RUPEE}1,250.75`);
  });

  it('keeps the trailing zero that makes paise readable', () => {
    // .50 must not be shortened to .5 — the agreed format is two decimals.
    expect(rupees(50)).toBe(`${RUPEE}0.50`);
    expect(rupees(45050)).not.toBe(`${RUPEE}450.5`);
  });

  it('pads single paise to two digits', () => {
    expect(rupees(5)).toBe(`${RUPEE}0.05`);
    expect(rupees(45005)).toBe(`${RUPEE}450.05`);
  });

  it('never shows a decimal for 99 paise vs 100 paise boundary', () => {
    expect(rupees(99)).toBe(`${RUPEE}0.99`);
    expect(rupees(100)).toBe(`${RUPEE}1`);
    expect(rupees(101)).toBe(`${RUPEE}1.01`);
  });
});

describe('rupees — negative adjustments', () => {
  it('puts the sign before the symbol, as ledger rows read it', () => {
    expect(rupees(-5000)).toBe(`-${RUPEE}50`);
    expect(rupees(-5050)).toBe(`-${RUPEE}50.50`);
    expect(rupees(-125000)).toBe(`-${RUPEE}1,250`);
  });

  it('handles a negative amount under one rupee', () => {
    expect(rupees(-1)).toBe(`-${RUPEE}0.01`);
    expect(rupees(-99)).toBe(`-${RUPEE}0.99`);
  });

  it('does not print a minus for negative zero', () => {
    expect(rupees(-0)).toBe(`${RUPEE}0`);
  });
});

describe('rupees — precision safety', () => {
  it('does not drift on amounts that break naive division', () => {
    // 0.1 + 0.2 style float error never reaches display because the split is
    // integer arithmetic, not `paise / 100`.
    expect(rupees(1000.1)).toBe(`${RUPEE}10`);
    expect(rupees(1000.6)).toBe(`${RUPEE}10.01`);
    expect(rupees(999999.999)).toBe(`${RUPEE}10,000`);
  });

  it('rounds a fractional paise to the nearest paise for display only', () => {
    expect(rupees(45050.4)).toBe(`${RUPEE}450.50`);
    expect(rupees(45050.6)).toBe(`${RUPEE}450.51`);
  });

  it('keeps big values exact', () => {
    expect(rupees(9007199254740991)).toBe(`${RUPEE}9,00,71,99,25,47,409.91`);
  });
});

describe('rupees — invalid input', () => {
  it('renders a dash for missing values, never a fake zero', () => {
    expect(rupees(null)).toBe(INVALID_MONEY);
    expect(rupees(undefined)).toBe(INVALID_MONEY);
  });

  it('renders a dash for non-finite numbers', () => {
    expect(rupees(NaN)).toBe(INVALID_MONEY);
    expect(rupees(Infinity)).toBe(INVALID_MONEY);
    expect(rupees(-Infinity)).toBe(INVALID_MONEY);
  });

  it('renders a dash for a non-number that slipped past the types', () => {
    // A malformed API payload must not print "₹undefined" on a money screen.
    expect(rupees('45000' as unknown as number)).toBe(INVALID_MONEY);
    expect(rupees({} as unknown as number)).toBe(INVALID_MONEY);
  });
});

describe('hasMoney', () => {
  it('separates "no figure" from a real zero', () => {
    expect(hasMoney(0)).toBe(true);
    expect(hasMoney(45000)).toBe(true);
    expect(hasMoney(null)).toBe(false);
    expect(hasMoney(undefined)).toBe(false);
    expect(hasMoney(NaN)).toBe(false);
  });
});

describe('formatDayLabel', () => {
  it('formats an ISO day without slipping a day in IST', () => {
    // A bare YYYY-MM-DD parsed as UTC would render 31 Oct east of Greenwich.
    expect(formatDayLabel('2026-11-01')).toBe('01 Nov');
    expect(formatDayLabel('2026-01-01')).toBe('01 Jan');
    expect(formatDayLabel('2026-12-31')).toBe('31 Dec');
  });
});
