import { z } from 'zod';

import {
  currencySchema,
  earningStatusSchema,
  moneyPaiseSchema,
  pageQuerySchema,
  publicIdSchema,
} from './common.js';

/**
 * /payments & /earnings — record-only ledger for V1 (§36a #6: no gateway,
 * no platform fees, no TDS/TDS-removal flows; system computes, humans record
 * — mark-paid must reconcile exactly: AMOUNT_MISMATCH, §12.4 P4).
 * Non-module convenience operations (approve/mark-pay) ride /earnings.
 */

export const earningDtoSchema = z.object({
  publicId: publicIdSchema,
  status: earningStatusSchema,
  amountPaise: moneyPaiseSchema,
  adjustmentPaise: z.number().int(),
  adjustmentReason: z.string().nullish(),
  currency: currencySchema,
  job: z.object({
    publicId: publicIdSchema,
    title: z.string(),
    startsOn: z.string(),
    endsOn: z.string(),
  }),
  worker: z.object({
    publicId: publicIdSchema,
    fullName: z.string(),
    photoUrl: z.string().url().nullish(),
  }).optional(), // absent on worker "my earnings" (self)
  attendanceMinutes: z.number().int(),
  approvedAt: z.string().datetime().nullish(),
  paidAt: z.string().datetime().nullish(),
  holdReason: z.string().nullish(),
  /**
   * The money split, snapshotted on the earning at pricing time. `amountPaise`
   * stays the net payable (what the worker receives); these make that number
   * explainable instead of magic: gross = wage earned, commissionPaise = platform
   * fee deducted from it, netPaise = gross - commission (== amountPaise on rows
   * priced after the split existed).
   */
  grossPaise: moneyPaiseSchema.nullish(),
  commissionPaise: moneyPaiseSchema.nullish(),
  netPaise: moneyPaiseSchema.nullish(),
  /** basis points, e.g. 1000 = 10% */
  commissionRateBp: z.number().int().nullish(),
});
export type EarningDto = z.infer<typeof earningDtoSchema>;

export const myEarningsQuerySchema = pageQuerySchema.extend({
  status: z.string().optional(), // comma-separated
});

export const jobEarningsQuerySchema = pageQuerySchema.extend({
  status: z.string().optional(),
});

// ---------------------------------------------------------------------------
// Employer: approve + mark paid
// ---------------------------------------------------------------------------

export const approveEarningsSchema = z.object({
  earningIds: z.array(publicIdSchema).min(1).max(200),
});
export type ApproveEarnings = z.infer<typeof approveEarningsSchema>;

export const markPaidSchema = z.object({
  /** optional subset — default: every APPROVED earning of the job */
  earningIds: z.array(publicIdSchema).min(1).max(200).optional(),
  reference: z.string().min(6).max(64), // UTR / bank ref / "cash" — STATE_MACHINES P4 floor is 6
  paidAt: z.string().datetime().optional(),
  evidenceUploadTicket: z.string().optional(), // receipt/photo presign result
  /** client's total echo — server must match locked amounts or 409 */
  totalPaise: moneyPaiseSchema,
  currency: currencySchema,
  note: z.string().max(255).optional(),
});
export type MarkPaid = z.infer<typeof markPaidSchema>;

export const paymentTransactionDtoSchema = z.object({
  publicId: publicIdSchema,
  status: z.enum(['PROCESSING', 'PAID', 'FAILED']),
  reference: z.string(),
  amountPaise: moneyPaiseSchema,
  currency: currencySchema,
  paidAt: z.string().datetime().nullish(),
  evidenceUrl: z.string().url().nullish(), // presigned, admin/owner only
  earnings: z.array(z.object({ earningId: publicIdSchema, amountPaise: moneyPaiseSchema })),
});
export type PaymentTransactionDto = z.infer<typeof paymentTransactionDtoSchema>;

// ---------------------------------------------------------------------------
// Admin oversight (§15 table: hold/release, corrections)
// ---------------------------------------------------------------------------

export const paymentHoldSchema = z.object({
  earningId: publicIdSchema,
  complaintId: publicIdSchema, // required link — every hold traces to a case
  reason: z.string().min(5).max(255),
});
export const paymentReleaseSchema = z.object({
  earningId: publicIdSchema,
  reason: z.string().min(5).max(255),
  restoreStatus: z.enum(['ELIGIBLE', 'APPROVED']),
});

export const payoutQueueQuerySchema = pageQuerySchema.extend({
  jobPublicId: publicIdSchema.optional(),
  workerPublicId: publicIdSchema.optional(),
  status: z.string().optional(),
});

export const paymentErrors = [
  'EARNING_STATE_INVALID', 'AMOUNT_MISMATCH', 'NOT_OWNER', 'NOT_JOB_PARTY', 'NOT_FOUND',
  'IDEMPOTENCY_KEY_REUSED', 'VALIDATION_FAILED', 'FORBIDDEN', 'ADMIN_PERMISSION_REQUIRED',
] as const;

// ---------------------------------------------------------------------------
// Phase 1 — commission policy, collections, payouts, refunds
// ---------------------------------------------------------------------------

export const commissionPolicySchema = z.object({
  rateBp: z.number().int().min(0).max(10_000), // basis points: 500 = 5.00%
  effectiveFrom: z.string().datetime(),
});
export type CommissionPolicyInput = z.infer<typeof commissionPolicySchema>;

export const collectionSimulationSchema = z.enum(['SUCCESS', 'FAILURE', 'PENDING', 'TIMEOUT', 'CANCELLED']);
export const payoutSimulationSchema = z.enum(['SUCCESS', 'FAILURE', 'TIMEOUT', 'PENDING']);

export const paymentSimulationSchema = z.object({
  collection: collectionSimulationSchema.optional(),
  payout: payoutSimulationSchema.optional(),
});
export type PaymentSimulation = z.infer<typeof paymentSimulationSchema>;

export const paymentOrderCreateSchema = z.object({
  jobPublicId: publicIdSchema,
  /** Mock-only hint (ignored by real adapters, rejected in production). */
  simulation: paymentSimulationSchema.optional(),
});
export type PaymentOrderCreate = z.infer<typeof paymentOrderCreateSchema>;

export const paymentAllocationSchema = z.object({
  earningPublicId: publicIdSchema,
  workerPublicId: publicIdSchema,
  workerName: z.string(),
  grossPaise: moneyPaiseSchema,
  commissionPaise: moneyPaiseSchema,
  netPaise: moneyPaiseSchema,
});
export type PaymentAllocation = z.infer<typeof paymentAllocationSchema>;

export const paymentPayoutLiteSchema = z.object({
  publicId: publicIdSchema,
  status: z.enum(['PENDING', 'PROCESSING', 'PAID', 'FAILED', 'REVERSED']),
  amountPaise: moneyPaiseSchema,
  failureReason: z.string().nullish(),
  providerTransferId: z.string().nullish(),
});
export type PaymentPayoutLite = z.infer<typeof paymentPayoutLiteSchema>;

export const paymentOrderDtoSchema = z.object({
  publicId: publicIdSchema,
  kind: z.literal('COLLECTION'),
  status: z.enum(['CREATED', 'PENDING', 'PROCESSING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED']),
  jobPublicId: publicIdSchema,
  jobTitle: z.string(),
  grossPaise: moneyPaiseSchema,
  commissionPaise: moneyPaiseSchema,
  netPaise: moneyPaiseSchema,
  gatewayFeePaise: moneyPaiseSchema,
  taxPaise: moneyPaiseSchema,
  amountPaise: moneyPaiseSchema,
  currency: currencySchema,
  provider: z.string().nullish(),
  providerOrderId: z.string().nullish(),
  checkoutUrl: z.string().nullish(),
  failureReason: z.string().nullish(),
  allocations: z.array(paymentAllocationSchema),
  payouts: z.array(paymentPayoutLiteSchema).optional(),
  createdAt: z.string(),
  paidAt: z.string().nullish(),
});
export type PaymentOrderDto = z.infer<typeof paymentOrderDtoSchema>;

export const paymentOrderPreviewSchema = z.object({
  jobPublicId: publicIdSchema,
  jobTitle: z.string(),
  currency: currencySchema,
  grossPaise: moneyPaiseSchema,
  commissionPaise: moneyPaiseSchema,
  netPaise: moneyPaiseSchema,
  gatewayFeePaise: moneyPaiseSchema,
  taxPaise: moneyPaiseSchema,
  totalPaise: moneyPaiseSchema,
  commissionRateBp: z.number().int(),
  commissionPolicyVersion: z.number().int(),
  allocations: z.array(paymentAllocationSchema),
  collectable: z.boolean(),
  blockedReason: z.string().nullish(),
  existingOrder: z.object({ publicId: publicIdSchema, status: z.string() }).nullish(),
});
export type PaymentOrderPreview = z.infer<typeof paymentOrderPreviewSchema>;

export const workerPayoutSchema = z.object({
  publicId: publicIdSchema,
  status: z.enum(['PENDING', 'PROCESSING', 'PAID', 'FAILED', 'REVERSED']),
  amountPaise: moneyPaiseSchema,
  currency: currencySchema,
  providerTransferId: z.string().nullish(),
  failureReason: z.string().nullish(),
  jobPublicId: publicIdSchema,
  jobTitle: z.string(),
  earningPublicId: publicIdSchema,
  createdAt: z.string(),
  paidAt: z.string().nullish(),
});
export type WorkerPayout = z.infer<typeof workerPayoutSchema>;

export const paymentRefundSchema = z.object({
  publicId: publicIdSchema,
  amountPaise: moneyPaiseSchema,
  reason: z.string(),
  status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED']),
  providerRefundId: z.string().nullish(),
  createdAt: z.string(),
});
export type PaymentRefundDto = z.infer<typeof paymentRefundSchema>;

export const paymentRefundInputSchema = z.object({
  reason: z.string().min(5).max(255),
});
export type PaymentRefundInput = z.infer<typeof paymentRefundInputSchema>;

export const payoutFailInputSchema = z.object({
  reason: z.string().min(5).max(255),
});
export type PayoutFailInput = z.infer<typeof payoutFailInputSchema>;

export const adminPaymentListQuerySchema = pageQuerySchema.extend({
  status: z.string().optional(),
  jobPublicId: publicIdSchema.optional(),
  reference: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});
export type AdminPaymentListQuery = z.infer<typeof adminPaymentListQuerySchema>;
