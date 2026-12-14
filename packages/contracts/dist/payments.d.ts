import { z } from 'zod';
/**
 * /payments & /earnings — record-only ledger for V1 (§36a #6: no gateway,
 * no platform fees, no TDS/TDS-removal flows; system computes, humans record
 * — mark-paid must reconcile exactly: AMOUNT_MISMATCH, §12.4 P4).
 * Non-module convenience operations (approve/mark-pay) ride /earnings.
 */
export declare const earningDtoSchema: z.ZodObject<{
    publicId: z.ZodString;
    status: z.ZodEnum<{
        CANCELLED: "CANCELLED";
        APPROVED: "APPROVED";
        PENDING: "PENDING";
        ELIGIBLE: "ELIGIBLE";
        PROCESSING: "PROCESSING";
        PAID: "PAID";
        FAILED: "FAILED";
        ON_HOLD: "ON_HOLD";
    }>;
    amountPaise: z.ZodNumber;
    adjustmentPaise: z.ZodNumber;
    adjustmentReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    currency: z.ZodLiteral<"INR">;
    job: z.ZodObject<{
        publicId: z.ZodString;
        title: z.ZodString;
        startsOn: z.ZodString;
        endsOn: z.ZodString;
    }, z.core.$strip>;
    worker: z.ZodOptional<z.ZodObject<{
        publicId: z.ZodString;
        fullName: z.ZodString;
        photoUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    attendanceMinutes: z.ZodNumber;
    approvedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    paidAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    holdReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    grossPaise: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    commissionPaise: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    netPaise: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    commissionRateBp: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>;
export type EarningDto = z.infer<typeof earningDtoSchema>;
export declare const myEarningsQuerySchema: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    status: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const jobEarningsQuerySchema: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    status: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const approveEarningsSchema: z.ZodObject<{
    earningIds: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export type ApproveEarnings = z.infer<typeof approveEarningsSchema>;
export declare const markPaidSchema: z.ZodObject<{
    earningIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    reference: z.ZodString;
    paidAt: z.ZodOptional<z.ZodString>;
    evidenceUploadTicket: z.ZodOptional<z.ZodString>;
    totalPaise: z.ZodNumber;
    currency: z.ZodLiteral<"INR">;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type MarkPaid = z.infer<typeof markPaidSchema>;
export declare const paymentTransactionDtoSchema: z.ZodObject<{
    publicId: z.ZodString;
    status: z.ZodEnum<{
        PROCESSING: "PROCESSING";
        PAID: "PAID";
        FAILED: "FAILED";
    }>;
    reference: z.ZodString;
    amountPaise: z.ZodNumber;
    currency: z.ZodLiteral<"INR">;
    paidAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    evidenceUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    earnings: z.ZodArray<z.ZodObject<{
        earningId: z.ZodString;
        amountPaise: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PaymentTransactionDto = z.infer<typeof paymentTransactionDtoSchema>;
export declare const paymentHoldSchema: z.ZodObject<{
    earningId: z.ZodString;
    complaintId: z.ZodString;
    reason: z.ZodString;
}, z.core.$strip>;
export declare const paymentReleaseSchema: z.ZodObject<{
    earningId: z.ZodString;
    reason: z.ZodString;
    restoreStatus: z.ZodEnum<{
        APPROVED: "APPROVED";
        ELIGIBLE: "ELIGIBLE";
    }>;
}, z.core.$strip>;
export declare const payoutQueueQuerySchema: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    jobPublicId: z.ZodOptional<z.ZodString>;
    workerPublicId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const paymentErrors: readonly ["EARNING_STATE_INVALID", "AMOUNT_MISMATCH", "NOT_OWNER", "NOT_JOB_PARTY", "NOT_FOUND", "IDEMPOTENCY_KEY_REUSED", "VALIDATION_FAILED", "FORBIDDEN", "ADMIN_PERMISSION_REQUIRED"];
export declare const commissionPolicySchema: z.ZodObject<{
    rateBp: z.ZodNumber;
    effectiveFrom: z.ZodString;
}, z.core.$strip>;
export type CommissionPolicyInput = z.infer<typeof commissionPolicySchema>;
export declare const collectionSimulationSchema: z.ZodEnum<{
    CANCELLED: "CANCELLED";
    PENDING: "PENDING";
    SUCCESS: "SUCCESS";
    FAILURE: "FAILURE";
    TIMEOUT: "TIMEOUT";
}>;
export declare const payoutSimulationSchema: z.ZodEnum<{
    PENDING: "PENDING";
    SUCCESS: "SUCCESS";
    FAILURE: "FAILURE";
    TIMEOUT: "TIMEOUT";
}>;
export declare const paymentSimulationSchema: z.ZodObject<{
    collection: z.ZodOptional<z.ZodEnum<{
        CANCELLED: "CANCELLED";
        PENDING: "PENDING";
        SUCCESS: "SUCCESS";
        FAILURE: "FAILURE";
        TIMEOUT: "TIMEOUT";
    }>>;
    payout: z.ZodOptional<z.ZodEnum<{
        PENDING: "PENDING";
        SUCCESS: "SUCCESS";
        FAILURE: "FAILURE";
        TIMEOUT: "TIMEOUT";
    }>>;
}, z.core.$strip>;
export type PaymentSimulation = z.infer<typeof paymentSimulationSchema>;
export declare const paymentOrderCreateSchema: z.ZodObject<{
    jobPublicId: z.ZodString;
    simulation: z.ZodOptional<z.ZodObject<{
        collection: z.ZodOptional<z.ZodEnum<{
            CANCELLED: "CANCELLED";
            PENDING: "PENDING";
            SUCCESS: "SUCCESS";
            FAILURE: "FAILURE";
            TIMEOUT: "TIMEOUT";
        }>>;
        payout: z.ZodOptional<z.ZodEnum<{
            PENDING: "PENDING";
            SUCCESS: "SUCCESS";
            FAILURE: "FAILURE";
            TIMEOUT: "TIMEOUT";
        }>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PaymentOrderCreate = z.infer<typeof paymentOrderCreateSchema>;
export declare const paymentAllocationSchema: z.ZodObject<{
    earningPublicId: z.ZodString;
    workerPublicId: z.ZodString;
    workerName: z.ZodString;
    grossPaise: z.ZodNumber;
    commissionPaise: z.ZodNumber;
    netPaise: z.ZodNumber;
}, z.core.$strip>;
export type PaymentAllocation = z.infer<typeof paymentAllocationSchema>;
export declare const paymentPayoutLiteSchema: z.ZodObject<{
    publicId: z.ZodString;
    status: z.ZodEnum<{
        PENDING: "PENDING";
        PROCESSING: "PROCESSING";
        PAID: "PAID";
        FAILED: "FAILED";
        REVERSED: "REVERSED";
    }>;
    amountPaise: z.ZodNumber;
    failureReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    providerTransferId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type PaymentPayoutLite = z.infer<typeof paymentPayoutLiteSchema>;
export declare const paymentOrderDtoSchema: z.ZodObject<{
    publicId: z.ZodString;
    kind: z.ZodLiteral<"COLLECTION">;
    status: z.ZodEnum<{
        CANCELLED: "CANCELLED";
        EXPIRED: "EXPIRED";
        PENDING: "PENDING";
        PROCESSING: "PROCESSING";
        PAID: "PAID";
        FAILED: "FAILED";
        CREATED: "CREATED";
        REFUNDED: "REFUNDED";
    }>;
    jobPublicId: z.ZodString;
    jobTitle: z.ZodString;
    grossPaise: z.ZodNumber;
    commissionPaise: z.ZodNumber;
    netPaise: z.ZodNumber;
    gatewayFeePaise: z.ZodNumber;
    taxPaise: z.ZodNumber;
    amountPaise: z.ZodNumber;
    currency: z.ZodLiteral<"INR">;
    provider: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    providerOrderId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    checkoutUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    failureReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    allocations: z.ZodArray<z.ZodObject<{
        earningPublicId: z.ZodString;
        workerPublicId: z.ZodString;
        workerName: z.ZodString;
        grossPaise: z.ZodNumber;
        commissionPaise: z.ZodNumber;
        netPaise: z.ZodNumber;
    }, z.core.$strip>>;
    payouts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        publicId: z.ZodString;
        status: z.ZodEnum<{
            PENDING: "PENDING";
            PROCESSING: "PROCESSING";
            PAID: "PAID";
            FAILED: "FAILED";
            REVERSED: "REVERSED";
        }>;
        amountPaise: z.ZodNumber;
        failureReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        providerTransferId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>>;
    createdAt: z.ZodString;
    paidAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type PaymentOrderDto = z.infer<typeof paymentOrderDtoSchema>;
export declare const paymentOrderPreviewSchema: z.ZodObject<{
    jobPublicId: z.ZodString;
    jobTitle: z.ZodString;
    currency: z.ZodLiteral<"INR">;
    grossPaise: z.ZodNumber;
    commissionPaise: z.ZodNumber;
    netPaise: z.ZodNumber;
    gatewayFeePaise: z.ZodNumber;
    taxPaise: z.ZodNumber;
    totalPaise: z.ZodNumber;
    commissionRateBp: z.ZodNumber;
    commissionPolicyVersion: z.ZodNumber;
    allocations: z.ZodArray<z.ZodObject<{
        earningPublicId: z.ZodString;
        workerPublicId: z.ZodString;
        workerName: z.ZodString;
        grossPaise: z.ZodNumber;
        commissionPaise: z.ZodNumber;
        netPaise: z.ZodNumber;
    }, z.core.$strip>>;
    collectable: z.ZodBoolean;
    blockedReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    existingOrder: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        publicId: z.ZodString;
        status: z.ZodString;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export type PaymentOrderPreview = z.infer<typeof paymentOrderPreviewSchema>;
export declare const workerPayoutSchema: z.ZodObject<{
    publicId: z.ZodString;
    status: z.ZodEnum<{
        PENDING: "PENDING";
        PROCESSING: "PROCESSING";
        PAID: "PAID";
        FAILED: "FAILED";
        REVERSED: "REVERSED";
    }>;
    amountPaise: z.ZodNumber;
    currency: z.ZodLiteral<"INR">;
    providerTransferId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    failureReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    jobPublicId: z.ZodString;
    jobTitle: z.ZodString;
    earningPublicId: z.ZodString;
    createdAt: z.ZodString;
    paidAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type WorkerPayout = z.infer<typeof workerPayoutSchema>;
export declare const paymentRefundSchema: z.ZodObject<{
    publicId: z.ZodString;
    amountPaise: z.ZodNumber;
    reason: z.ZodString;
    status: z.ZodEnum<{
        PENDING: "PENDING";
        FAILED: "FAILED";
        SUCCEEDED: "SUCCEEDED";
    }>;
    providerRefundId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    createdAt: z.ZodString;
}, z.core.$strip>;
export type PaymentRefundDto = z.infer<typeof paymentRefundSchema>;
export declare const paymentRefundInputSchema: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
export type PaymentRefundInput = z.infer<typeof paymentRefundInputSchema>;
export declare const payoutFailInputSchema: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
export type PayoutFailInput = z.infer<typeof payoutFailInputSchema>;
export declare const adminPaymentListQuerySchema: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    status: z.ZodOptional<z.ZodString>;
    jobPublicId: z.ZodOptional<z.ZodString>;
    reference: z.ZodOptional<z.ZodString>;
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type AdminPaymentListQuery = z.infer<typeof adminPaymentListQuerySchema>;
//# sourceMappingURL=payments.d.ts.map