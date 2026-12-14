import { z } from 'zod';
/**
 * Hirer (employer) verification — the "Verify to hire" gate (§36a #10).
 *
 * Two checks, both decided by a human admin, never auto-approved:
 *   KYC  — reuses the account-level /kyc machine (id + photos + consent).
 *   MSME — Udyam registration number, reviewed against the Udyam portal.
 *
 * Signup and browsing stay open; publishing a job requires both VERIFIED.
 */
export declare const employerCheckStatusSchema: z.ZodEnum<{
    REJECTED: "REJECTED";
    NOT_STARTED: "NOT_STARTED";
    SUBMITTED: "SUBMITTED";
    UNDER_REVIEW: "UNDER_REVIEW";
    VERIFIED: "VERIFIED";
}>;
export type EmployerCheckStatus = z.infer<typeof employerCheckStatusSchema>;
export declare const employerCheckKindSchema: z.ZodEnum<{
    KYC: "KYC";
    MSME: "MSME";
}>;
export type EmployerCheckKind = z.infer<typeof employerCheckKindSchema>;
/** UDYAM-TN-01-0012345 — state code + district + 7-digit serial. */
export declare const UDYAM_RE: RegExp;
export declare const msmeSubmitSchema: z.ZodObject<{
    udyamNumber: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
}, z.core.$strip>;
export type MsmeSubmit = z.infer<typeof msmeSubmitSchema>;
export declare const employerVerificationDecisionSchema: z.ZodObject<{
    decision: z.ZodEnum<{
        APPROVE: "APPROVE";
        REJECT: "REJECT";
    }>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type EmployerVerificationDecision = z.infer<typeof employerVerificationDecisionSchema>;
export declare const employerVerificationCheckDtoSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        KYC: "KYC";
        MSME: "MSME";
    }>;
    status: z.ZodEnum<{
        REJECTED: "REJECTED";
        NOT_STARTED: "NOT_STARTED";
        SUBMITTED: "SUBMITTED";
        UNDER_REVIEW: "UNDER_REVIEW";
        VERIFIED: "VERIFIED";
    }>;
    reference: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    rejectionReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    submittedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    decidedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    publicId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type EmployerVerificationCheckDto = z.infer<typeof employerVerificationCheckDtoSchema>;
export declare const employerVerificationDtoSchema: z.ZodObject<{
    employerProfilePublicId: z.ZodString;
    orgName: z.ZodString;
    checks: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            KYC: "KYC";
            MSME: "MSME";
        }>;
        status: z.ZodEnum<{
            REJECTED: "REJECTED";
            NOT_STARTED: "NOT_STARTED";
            SUBMITTED: "SUBMITTED";
            UNDER_REVIEW: "UNDER_REVIEW";
            VERIFIED: "VERIFIED";
        }>;
        reference: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        rejectionReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        submittedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        decidedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        publicId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    canHire: z.ZodBoolean;
    blockedBy: z.ZodArray<z.ZodEnum<{
        KYC: "KYC";
        MSME: "MSME";
    }>>;
    verificationStatus: z.ZodString;
}, z.core.$strip>;
export type EmployerVerificationDto = z.infer<typeof employerVerificationDtoSchema>;
export declare const employerVerificationQueueItemSchema: z.ZodObject<{
    publicId: z.ZodString;
    kind: z.ZodEnum<{
        KYC: "KYC";
        MSME: "MSME";
    }>;
    status: z.ZodEnum<{
        REJECTED: "REJECTED";
        NOT_STARTED: "NOT_STARTED";
        SUBMITTED: "SUBMITTED";
        UNDER_REVIEW: "UNDER_REVIEW";
        VERIFIED: "VERIFIED";
    }>;
    orgName: z.ZodString;
    city: z.ZodString;
    contactName: z.ZodString;
    udyamNumber: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    submittedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type EmployerVerificationQueueItem = z.infer<typeof employerVerificationQueueItemSchema>;
//# sourceMappingURL=employerVerification.d.ts.map