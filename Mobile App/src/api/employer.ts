import { api } from '@/api/client';

/**
 * Employer home summary (Phase 1) — one request covering ALL the employer's live
 * jobs. Replaces the old per-job fan-out that only looked at three jobs, so the
 * dashboard can no longer under-report money or attendance.
 */
export type EmployerSummary = {
  seatsFilled: number;
  seatsRequired: number;
  openSeats: number;
  applicationsWaiting: number;
  earningsReadyToApprove: { paise: number; count: number };
  attendanceToday: {
    checkedIn: number;
    expected: number;
    absent: { jobPublicId: string; jobTitle: string; names: string[] }[];
  };
};

export const employerApi = {
  summary: () => api.get<EmployerSummary>('/jobs/mine/summary'),
};

/* ------------------------------------------------------------------ */
/* Hirer verification (KYC + MSME) — the verify-to-hire gate           */
/* ------------------------------------------------------------------ */

export type EmployerCheckStatus =
  | 'NOT_STARTED'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED';
export type EmployerCheckKind = 'KYC' | 'MSME';

export type EmployerVerificationCheck = {
  kind: EmployerCheckKind;
  status: EmployerCheckStatus;
  /** masked PAN for KYC, the Udyam number for MSME */
  reference?: string | null;
  rejectionReason?: string | null;
  submittedAt?: string | null;
  decidedAt?: string | null;
  publicId?: string | null;
};

export type EmployerVerification = {
  employerProfilePublicId: string;
  orgName: string;
  checks: EmployerVerificationCheck[];
  /** false → the API refuses to publish a job (KYC_REQUIRED) */
  canHire: boolean;
  blockedBy: EmployerCheckKind[];
  verificationStatus: string;
};

export const employerVerificationApi = {
  status: () => api.get<EmployerVerification>('/employer/verification'),
  submitMsme: (udyamNumber: string) =>
    api.post<EmployerVerificationCheck>('/employer/verification/msme', { udyamNumber }),
};
