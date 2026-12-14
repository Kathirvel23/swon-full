import { z } from 'zod';

import { publicIdSchema } from './common.js';

/**
 * Hirer (employer) verification — the "Verify to hire" gate (§36a #10).
 *
 * Two checks, both decided by a human admin, never auto-approved:
 *   KYC  — reuses the account-level /kyc machine (id + photos + consent).
 *   MSME — Udyam registration number, reviewed against the Udyam portal.
 *
 * Signup and browsing stay open; publishing a job requires both VERIFIED.
 */

export const employerCheckStatusSchema = z.enum([
  'NOT_STARTED',
  'SUBMITTED',
  'UNDER_REVIEW',
  'VERIFIED',
  'REJECTED',
]);
export type EmployerCheckStatus = z.infer<typeof employerCheckStatusSchema>;

export const employerCheckKindSchema = z.enum(['KYC', 'MSME']);
export type EmployerCheckKind = z.infer<typeof employerCheckKindSchema>;

/** UDYAM-TN-01-0012345 — state code + district + 7-digit serial. */
export const UDYAM_RE = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;

export const msmeSubmitSchema = z.object({
  udyamNumber: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(z.string().regex(UDYAM_RE, 'Enter a valid Udyam number (UDYAM-XX-00-0000000)')),
});
export type MsmeSubmit = z.infer<typeof msmeSubmitSchema>;

export const employerVerificationDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().min(3).max(300).optional(),
});
export type EmployerVerificationDecision = z.infer<typeof employerVerificationDecisionSchema>;

export const employerVerificationCheckDtoSchema = z.object({
  kind: employerCheckKindSchema,
  status: employerCheckStatusSchema,
  /** masked PAN for KYC, the Udyam number for MSME */
  reference: z.string().nullish(),
  rejectionReason: z.string().nullish(),
  submittedAt: z.string().datetime().nullish(),
  decidedAt: z.string().datetime().nullish(),
  publicId: publicIdSchema.nullish(),
});
export type EmployerVerificationCheckDto = z.infer<typeof employerVerificationCheckDtoSchema>;

export const employerVerificationDtoSchema = z.object({
  employerProfilePublicId: publicIdSchema,
  orgName: z.string(),
  checks: z.array(employerVerificationCheckDtoSchema),
  /** false → publishing a job is refused with KYC_REQUIRED */
  canHire: z.boolean(),
  blockedBy: z.array(employerCheckKindSchema),
  /** mirror of employer_profile.verification_status, kept in sync by the API */
  verificationStatus: z.string(),
});
export type EmployerVerificationDto = z.infer<typeof employerVerificationDtoSchema>;

export const employerVerificationQueueItemSchema = z.object({
  publicId: publicIdSchema,
  kind: employerCheckKindSchema,
  status: employerCheckStatusSchema,
  orgName: z.string(),
  city: z.string(),
  contactName: z.string(),
  udyamNumber: z.string().nullish(),
  submittedAt: z.string().datetime().nullish(),
});
export type EmployerVerificationQueueItem = z.infer<
  typeof employerVerificationQueueItemSchema
>;
