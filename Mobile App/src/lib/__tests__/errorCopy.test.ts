/**
 * Guards the promise behind lib/errorCopy: no backend message reaches a worker
 * as a code or as engineer-speak. The inputs below are the shapes the API
 * actually returns (ApiError codes from common/all-exceptions.filter.ts and the
 * per-field details array from common/zod.ts).
 */
import { friendlyMessage } from '../errorCopy';

const NEVER_TECHNICAL = /_|VALIDATION|OTP|must be|is required|\[object|undefined/i;

function say(input: Parameters<typeof friendlyMessage>[0]): string {
  const out = friendlyMessage(input);
  expect(out.length).toBeGreaterThan(0);
  expect(out).not.toMatch(NEVER_TECHNICAL);
  expect(out.endsWith('.')).toBe(true);
  return out;
}

describe('friendlyMessage', () => {
  it('turns a zod field error into an instruction naming the field', () => {
    expect(
      say({
        status: 422,
        message: 'VALIDATION_FAILED',
        details: [{ path: 'endsOn', message: 'endsOn must be on or after startsOn' }],
      }),
    ).toBe('Please check the ending date and try again.');
  });

  it('names the field for each form control the job post uses', () => {
    const fields: Array<[string, string]> = [
      ['startsOn', 'starting date'],
      ['endTime', 'end time'],
      ['payMaxPaise', 'pay amount'],
      ['slots', 'number of people'],
      ['areaId', 'area'],
      ['title', 'job title'],
    ];
    for (const [path, label] of fields) {
      expect(say({ status: 422, message: 'VALIDATION_FAILED', details: [{ path, message: 'x' }] })).toBe(
        `Please check the ${label} and try again.`,
      );
    }
  });

  it('survives a raw zod issue whose path is an array', () => {
    // Regression: path.split threw a TypeError, killing the error sentence.
    expect(say({ status: 422, message: 'VALIDATION_FAILED', details: [{ path: ['payload', 'slots'], message: 'x' }] })).toBe(
      'Please check the number of people and try again.',
    );
  });

  it('replaces zod engine wording with a plain instruction', () => {
    expect(say({ status: 422, message: 'VALIDATION_FAILED', details: [{ path: 'notes', message: 'Too small: expected string to have >=2 characters' }] })).toBe(
      'Please fill in the highlighted fields.',
    );
  });

  it('explains a cooldown without the seconds count or the code', () => {
    const out = say({ status: 429, message: 'OTP_COOLDOWN' });
    expect(out).toMatch(/wait/i);
  });

  it('never leaks a code for a message it does not know', () => {
    expect(say({ status: 400, message: 'SOMETHING_WEIRD_CODE' })).toBe('Something went wrong. Please try again.');
  });

  it('maps transport failures to plain sentences', () => {
    expect(say({ kind: 'network', message: 'Network request failed' })).toMatch(/internet/i);
    expect(say({ status: 500, message: 'INTERNAL_ERROR' })).toMatch(/our side/i);
    expect(say({ status: 401, message: 'UNAUTHENTICATED' })).toMatch(/log in/i);
  });
});
