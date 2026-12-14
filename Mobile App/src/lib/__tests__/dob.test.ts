import {
  ageOn,
  dayOptions,
  daysInMonth,
  isAdult,
  MAX_AGE_YEARS,
  MIN_WORK_AGE_YEARS,
  monthOptions,
  splitYmd,
  yearOptions,
  ymd,
} from '../dob';

/**
 * Date-of-birth rules for worker sign-up. Runs without a device so the 18+
 * gate and the "never shift a day" rule stay verified on every `npm test`.
 */

describe('ageOn', () => {
  const now = new Date(2026, 9, 31); // 31 Oct 2026, local (IST on the target phone)

  it('counts whole years on the birthday itself', () => {
    expect(ageOn('2000-10-31', now)).toBe(26);
  });

  it('subtracts a year the day before the birthday', () => {
    expect(ageOn('2000-11-01', now)).toBe(25);
  });

  it('rejects impossible dates', () => {
    expect(ageOn('2001-02-30', now)).toBeNull();
    expect(ageOn('2001-13-01', now)).toBeNull();
    expect(ageOn('31-10-2000', now)).toBeNull();
  });

  it('accepts 29 February only in a leap year', () => {
    expect(ageOn('2004-02-29', now)).toBe(22);
    expect(ageOn('2001-02-29', now)).toBeNull();
  });
});

describe('isAdult', () => {
  const now = new Date(2026, 9, 31);

  it('accepts a worker whose 18th birthday is today', () => {
    expect(isAdult('2008-10-31', now)).toBe(true);
  });

  it('refuses one more day of waiting', () => {
    expect(isAdult('2008-11-01', now)).toBe(false);
  });

  it('refuses a clearly under-age date', () => {
    expect(isAdult('2012-05-04', now)).toBe(false);
  });
});

describe('picker parts', () => {
  it('never lets a date slip a day (text in, text out)', () => {
    expect(ymd('31', '10', '2000')).toBe('2000-10-31');
    expect(splitYmd('2000-10-31')).toEqual({ day: '31', month: '10', year: '2000' });
  });

  it('returns blanks for an incomplete or malformed value', () => {
    expect(ymd('', '10', '2000')).toBe('');
    expect(splitYmd(undefined)).toEqual({ day: '', month: '', year: '' });
  });

  it('clamps day options to the chosen month', () => {
    expect(dayOptions('02', '2001').length).toBe(28);
    expect(dayOptions('02', '2004').length).toBe(29); // leap year
    expect(dayOptions('10', '2000').length).toBe(31);
  });

  it('offers years from 18 up to the age ceiling', () => {
    const now = new Date(2026, 9, 31);
    const years = yearOptions(now);
    expect(years[0].value).toBe(String(now.getFullYear() - MIN_WORK_AGE_YEARS));
    expect(years[years.length - 1].value).toBe(String(now.getFullYear() - MAX_AGE_YEARS));
  });

  it('offers months 01..12', () => {
    const months = monthOptions();
    expect(months.map((m) => m.value)).toEqual([
      '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12',
    ]);
  });

  it('knows month lengths', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2025, 12)).toBe(31);
  });
});
