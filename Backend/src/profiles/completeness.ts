/**
 * Profile completeness (§9 H1/H2, §11.1 onboarding nudge).
 * Percentages are shown in the app ("Profile 65%") and drive the
 * profileCompletePct column. Weights are deterministic and tested.
 *
 * Worker  (total 100): fullName 25 · photo 15 · area 15 · skills≥1 20 ·
 *                      availability≥1 15 · bio 5 · experience 5
 * Employer (total 100): details 45 · MSME verified 25 · KYC verified 30.
 *
 * A hirer used to score 100 the moment they typed their names, which told the
 * dashboard the account was finished while nothing had been proven. Details now
 * cap at 45, and the last 55 points only move when the Udyam number (25) and the
 * signer's KYC (30) come back VERIFIED.
 */

export interface WorkerCompletenessInput {
  fullName: string | null | undefined;
  photoStorageKey: string | null | undefined;
  areaId: string | bigint | null | undefined;
  bio: string | null | undefined;
  experienceYears: number | null | undefined;
  skillsCount: number;
  availabilityCount: number;
}

export function computeWorkerCompletePct(i: WorkerCompletenessInput): number {
  let pct = 0;
  if (i.fullName && i.fullName.trim().length >= 2) pct += 25;
  if (i.photoStorageKey) pct += 15;
  if (i.areaId) pct += 15;
  if (i.skillsCount >= 1) pct += 20;
  if (i.availabilityCount >= 1) pct += 15;
  if (i.bio && i.bio.trim().length > 0) pct += 5;
  if (i.experienceYears != null) pct += 5;
  return Math.min(100, pct);
}

export interface EmployerCompletenessInput {
  orgName: string | null | undefined;
  orgType: string | null | undefined;
  contactName: string | null | undefined;
  city: string | null | undefined;
  areaId: string | bigint | null | undefined;
  addressLine: string | null | undefined;
  /** latest KYC submission status for the account (VERIFIED unlocks 30). */
  kycStatus?: string | null;
  /** MSME (Udyam) check status (VERIFIED unlocks 25). */
  msmeStatus?: string | null;
}

export function computeEmployerCompletePct(i: EmployerCompletenessInput): number {
  // --- typing your details: 45 in total (never 100 on its own) ---
  let pct = 0;
  if (i.orgName && i.orgName.trim().length >= 2) pct += 12;
  if (i.contactName && i.contactName.trim().length >= 2) pct += 8;
  if (i.city && i.city.trim().length >= 2) pct += 8;
  if (i.areaId) pct += 10;
  if (i.addressLine && i.addressLine.trim().length >= 3) pct += 4;
  if (i.orgType) pct += 3;
  // --- proving them: MSME first, then the signer's KYC ---
  if (i.msmeStatus === 'VERIFIED') pct += 25;
  if (i.kycStatus === 'VERIFIED') pct += 30;
  return Math.min(100, pct);
}
