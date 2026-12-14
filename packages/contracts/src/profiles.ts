import { z } from 'zod';

import { latSchema, lngSchema, publicIdSchema, roleSchema } from './common.js';

/**
 * /me, /workers, /employers — own-account & profile operations (§14 rows 2–4).
 * UI hiding is UX only: every mutation is self-scoped server-side (§15).
 */

/**
 * Worker engagement preference — mutually exclusive on the minimal profile.
 * `DAILY`    — daily wage work: paid per day, regular/ongoing.
 * `CONTRACT` — contract/shift work: fixed period (project, event, weekend).
 * Optional in the API (existing profiles predate it); the app asks for a choice.
 */
export const workerWorkTypeSchema = z.enum(['DAILY', 'CONTRACT']);
export type WorkerWorkType = z.infer<typeof workerWorkTypeSchema>;

// ---------------------------------------------------------------------------
// Worker profile
// ---------------------------------------------------------------------------

export const workerProfilePatchSchema = z
  .object({
    fullName: z.string().min(2).max(120).optional(),
    bio: z.string().max(500).optional(),
    city: z.string().min(2).max(60).optional(),
    areaId: publicIdSchema.optional(),
    experienceYears: z.number().int().min(0).max(50).optional(),
    photoUploadTicket: z.string().optional(), // result of presign flow (§14 file rules)
    openToWork: z.boolean().optional(),
    workType: workerWorkTypeSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Empty patch');
export type WorkerProfilePatch = z.infer<typeof workerProfilePatchSchema>;

export const skillsInputSchema = z.object({
  skills: z
    .array(z.object({ skillId: publicIdSchema, yearsHint: z.number().int().min(0).max(50).nullish() }))
    .max(30),
});
export type SkillsInput = z.infer<typeof skillsInputSchema>;

export const availabilitySlotInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fromTime: z.string().regex(/^\d{2}:\d{2}$/),
  toTime: z.string().regex(/^\d{2}:\d{2}$/),
  areaId: publicIdSchema.optional(), // omitted = home area only
});
export const availabilityPutSchema = z.object({
  slots: z.array(availabilitySlotInputSchema).max(20),
});
export type AvailabilityPut = z.infer<typeof availabilityPutSchema>;

export const availabilitySlotDtoSchema = z.object({
  publicId: publicIdSchema,
  date: z.string(),
  fromTime: z.string(),
  toTime: z.string(),
  areaId: publicIdSchema.nullish(),
});

export const workerProfileDtoSchema = z.object({
  publicId: publicIdSchema,
  fullName: z.string(),
  photoUrl: z.string().url().nullish(), // presigned, short-lived
  city: z.string().nullish(),
  area: z.object({ publicId: publicIdSchema, name: z.string() }).nullish(),
  bio: z.string().nullish(),
  experienceYears: z.number().int().nullish(),
  openToWork: z.boolean(),
  workType: workerWorkTypeSchema.nullish(),
  skills: z.array(z.object({ skillId: publicIdSchema, name: z.string(), yearsHint: z.number().int().nullish() })),
  avgRatingMilli: z.number().int(),
  ratingsCount: z.number().int(),
  jobsDoneCount: z.number().int(),
  profileCompletePct: z.number().int(),
  kycBadge: z.boolean(), // VERIFIED only
  availability: z.array(availabilitySlotDtoSchema),
});
export type WorkerProfileDto = z.infer<typeof workerProfileDtoSchema>;

/** Employer's safe view of a worker (job-context only — §14 /workers row). */
export const workerSafeViewSchema = z.object({
  publicId: publicIdSchema,
  fullName: z.string(),
  photoUrl: z.string().url().nullish(),
  avgRatingMilli: z.number().int(),
  ratingsCount: z.number().int(),
  jobsDoneCount: z.number().int(),
  kycBadge: z.boolean(),
  skills: z.array(z.object({ skillId: publicIdSchema, name: z.string() })),
  distanceBand: z.string().optional(), // V1 distance band, not exact pin (§18)
});
export type WorkerSafeView = z.infer<typeof workerSafeViewSchema>;

// ---------------------------------------------------------------------------
// Employer org profile
// ---------------------------------------------------------------------------

export const orgPatchSchema = z
  .object({
    orgName: z.string().min(2).max(120).optional(),
    orgType: z.enum(['INDIVIDUAL', 'FIRM', 'COMPANY', 'GOVT', 'NGO']).optional(),
    contactName: z.string().min(2).max(120).optional(),
    city: z.string().min(2).max(60).optional(),
    areaId: publicIdSchema.optional(),
    addressLine: z.string().min(3).max(255).optional(),
    panRef: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN format').nullish(),
    gstin: z.string().length(15).nullish(),
    welfareDefaults: z.array(z.string()).max(20).optional(), // welfare codes
  })
  .refine((v) => Object.keys(v).length > 0, 'Empty patch');
export type OrgPatch = z.infer<typeof orgPatchSchema>;

export const orgDtoSchema = z.object({
  publicId: publicIdSchema,
  orgName: z.string(),
  orgType: z.enum(['INDIVIDUAL', 'FIRM', 'COMPANY', 'GOVT', 'NGO']),
  contactName: z.string(),
  city: z.string(),
  area: z.object({ publicId: publicIdSchema, name: z.string() }),
  addressLine: z.string(),
  verificationStatus: z.string(),
  avgRatingMilli: z.number().int(),
  ratingsCount: z.number().int(),
  jobsPostedCount: z.number().int(),
  completenessPct: z.number().int(),
});
export type OrgDto = z.infer<typeof orgDtoSchema>;

// ---------------------------------------------------------------------------
// GET /me
// ---------------------------------------------------------------------------

export const meDtoSchema = z.object({
  account: z.object({
    publicId: publicIdSchema,
    /** NULL until onboarding completes role selection */
    role: roleSchema.nullable(),
    phoneMasked: z.string(),
    status: z.string(),
  }),
  workerProfile: z.union([workerProfileDtoSchema, z.null()]),
  org: z.union([orgDtoSchema, z.null()]),
  notificationPrefs: z.object({
    pushEnabled: z.boolean(),
    smsEnabled: z.boolean(),
    quietHours: z.string().nullish(),
  }),
});
export type MeDto = z.infer<typeof meDtoSchema>;

// ---------------------------------------------------------------------------
// POST /me/onboarding — role selection + minimal profile (§11.1, one role per account)
// ---------------------------------------------------------------------------

export const onboardInputSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('worker'),
    fullName: z.string().min(2).max(120),
    /**
     * Date of birth — calendar date, "YYYY-MM-DD" (Asia/Kolkata; never a
     * timestamp, so it cannot shift a day in transit). Workers must be adults:
     * the API rejects an under-18 date with VALIDATION_FAILED. Optional in the
     * CONTRACT only so clients/profiles that predate the field keep working —
     * the sign-up screen always sends it.
     */
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
      .optional(),
    /** Optional contact email — collected at sign-up, never verified. */
    email: z.string().trim().email().max(254).optional(),
    city: z.string().min(2).max(60).optional(),
    areaId: publicIdSchema.optional(),
    bio: z.string().max(500).optional(),
    // Field of work — up to 3 skills chosen at onboarding (catalog skills).
    skills: z.array(publicIdSchema).max(3).optional(),
    // Engagement preference — mutually exclusive (see workerWorkTypeSchema).
    workType: workerWorkTypeSchema.optional(),
  }),
  z.object({
    role: z.literal('employer'),
    orgName: z.string().min(2).max(120),
    orgType: z.enum(['INDIVIDUAL', 'FIRM', 'COMPANY', 'GOVT', 'NGO']).optional(),
    contactName: z.string().min(2).max(120),
    city: z.string().min(2).max(60),
    areaId: publicIdSchema,
    addressLine: z.string().min(3).max(255),
    panRef: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN format').nullish(),
    gstin: z.string().length(15).nullish(),
  }),
]);
export type OnboardInput = z.infer<typeof onboardInputSchema>;

/**
 * Self-serve account deletion (Play Store requirement, 2026-10-23).
 * The literal makes an accidental call impossible: the client must send
 * `{ "confirm": "DELETE" }` after an explicit user confirmation.
 */
export const deleteAccountInputSchema = z.object({
  confirm: z.literal('DELETE'),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountInputSchema>;

/**
 * Switch role (conversion). One role per account stays the rule: the user asks,
 * support decides, and only an approved request flips `account.role`.
 * `reason` is shown to the reviewer — it is the only place the "why" is kept.
 */
export const roleChangeInputSchema = z.object({
  toRole: z.enum(['worker', 'employer']),
  reason: z.string().trim().min(10, 'Please tell us a little more').max(500),
  /** Only meaningful when toRole is 'worker' — the kind of work they want. */
  workType: workerWorkTypeSchema.optional(),
});
export type RoleChangeInput = z.infer<typeof roleChangeInputSchema>;

export const roleChangeDecisionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(300).optional(),
});
export type RoleChangeDecisionInput = z.infer<typeof roleChangeDecisionSchema>;

export type RoleChangeRole = 'worker' | 'employer';
export type RoleChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';

export type RoleChangeRequestDto = {
  publicId: string;
  fromRole: RoleChangeRole;
  toRole: RoleChangeRole;
  reason: string;
  status: RoleChangeStatus;
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  /** Work kind the user asked for (worker targets only). */
  workType: 'DAILY' | 'CONTRACT' | null;
};
