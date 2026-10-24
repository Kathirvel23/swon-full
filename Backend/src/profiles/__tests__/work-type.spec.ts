import { onboardInputSchema, workerProfilePatchSchema } from '@workbridge/contracts';
import { describe, expect, it } from 'vitest';

/**
 * Minimal-profile "work type" contract: one of two mutually exclusive values,
 * optional in the API (profiles created before it exist are still valid).
 */
describe('worker work type', () => {
  const base = { role: 'worker' as const, fullName: 'Asha R' };

  it('accepts both mutually exclusive choices', () => {
    expect(onboardInputSchema.safeParse({ ...base, workType: 'DAILY' }).success).toBe(true);
    expect(onboardInputSchema.safeParse({ ...base, workType: 'CONTRACT' }).success).toBe(true);
  });

  it('rejects an unknown value and keeps the field optional', () => {
    expect(onboardInputSchema.safeParse({ ...base, workType: 'WEEKLY' }).success).toBe(false);
    expect(onboardInputSchema.safeParse(base).success).toBe(true);
  });

  it('is updatable from the profile editor with the same guard', () => {
    expect(workerProfilePatchSchema.safeParse({ workType: 'CONTRACT' }).success).toBe(true);
    expect(workerProfilePatchSchema.safeParse({ workType: 'NOPE' }).success).toBe(false);
  });
});
