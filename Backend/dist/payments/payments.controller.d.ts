import type { ApproveEarnings, MarkPaid, PaymentOrderCreate } from '@workbridge/contracts';
import { type AuthenticatedRequest } from '../common/guards.js';
import { PaymentsService } from './payments.service.js';
import { Phase1PaymentsService } from './phase1-payments.service.js';
export declare class PaymentsController {
    private readonly payments;
    private readonly phase1;
    constructor(payments: PaymentsService, phase1: Phase1PaymentsService);
    my(req: AuthenticatedRequest, query: {
        cursor?: string;
        limit?: string;
        status?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: "PENDING" | "CANCELLED" | "PAID" | "FAILED" | "PROCESSING" | "ELIGIBLE" | "APPROVED" | "ON_HOLD";
            amountPaise: number;
            adjustmentPaise: number;
            currency: "INR";
            job: {
                publicId: string;
                title: string;
                startsOn: string;
                endsOn: string;
            };
            attendanceMinutes: number;
            adjustmentReason?: string | null | undefined;
            worker?: {
                publicId: string;
                fullName: string;
                photoUrl?: string | null | undefined;
            } | undefined;
            approvedAt?: string | null | undefined;
            paidAt?: string | null | undefined;
            holdReason?: string | null | undefined;
        }[];
        meta: {
            nextCursor: string | null;
            limit: number;
        };
    }>;
    forJob(req: AuthenticatedRequest, publicId: string, query: {
        cursor?: string;
        limit?: string;
        status?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: "PENDING" | "CANCELLED" | "PAID" | "FAILED" | "PROCESSING" | "ELIGIBLE" | "APPROVED" | "ON_HOLD";
            amountPaise: number;
            adjustmentPaise: number;
            currency: "INR";
            job: {
                publicId: string;
                title: string;
                startsOn: string;
                endsOn: string;
            };
            attendanceMinutes: number;
            adjustmentReason?: string | null | undefined;
            worker?: {
                publicId: string;
                fullName: string;
                photoUrl?: string | null | undefined;
            } | undefined;
            approvedAt?: string | null | undefined;
            paidAt?: string | null | undefined;
            holdReason?: string | null | undefined;
        }[];
        meta: {
            nextCursor: string | null;
            limit: number;
        };
    }>;
    approve(req: AuthenticatedRequest, body: ApproveEarnings, key?: string): Promise<{
        data: {
            approved: number;
        };
    }>;
    paid(req: AuthenticatedRequest, body: MarkPaid, key?: string): Promise<{
        data: {
            publicId: string;
            status: "PAID" | "FAILED" | "PROCESSING";
            reference: string;
            amountPaise: number;
            currency: "INR";
            earnings: {
                earningId: string;
                amountPaise: number;
            }[];
            paidAt?: string | null | undefined;
            evidenceUrl?: string | null | undefined;
        };
    }>;
    preview(req: AuthenticatedRequest, jobPublicId?: string): Promise<{
        error: {
            code: string;
            message: string;
        };
        data?: undefined;
    } | {
        data: {
            jobPublicId: string;
            jobTitle: string;
            currency: "INR";
            grossPaise: number;
            commissionPaise: number;
            netPaise: number;
            gatewayFeePaise: number;
            taxPaise: number;
            totalPaise: number;
            commissionRateBp: number;
            commissionPolicyVersion: number;
            allocations: {
                earningPublicId: string;
                workerPublicId: string;
                workerName: string;
                grossPaise: number;
                commissionPaise: number;
                netPaise: number;
            }[];
            collectable: boolean;
            blockedReason?: string | null | undefined;
            existingOrder?: {
                publicId: string;
                status: string;
            } | null | undefined;
        };
        error?: undefined;
    }>;
    createOrder(req: AuthenticatedRequest, body: PaymentOrderCreate, key?: string): Promise<{
        data: {
            publicId: string;
            kind: "COLLECTION";
            status: "PENDING" | "CANCELLED" | "PAID" | "FAILED" | "PROCESSING" | "CREATED" | "EXPIRED" | "REFUNDED";
            jobPublicId: string;
            jobTitle: string;
            grossPaise: number;
            commissionPaise: number;
            netPaise: number;
            gatewayFeePaise: number;
            taxPaise: number;
            amountPaise: number;
            currency: "INR";
            allocations: {
                earningPublicId: string;
                workerPublicId: string;
                workerName: string;
                grossPaise: number;
                commissionPaise: number;
                netPaise: number;
            }[];
            createdAt: string;
            provider?: string | null | undefined;
            providerOrderId?: string | null | undefined;
            checkoutUrl?: string | null | undefined;
            failureReason?: string | null | undefined;
            payouts?: {
                publicId: string;
                status: "PENDING" | "PAID" | "FAILED" | "PROCESSING" | "REVERSED";
                amountPaise: number;
                failureReason?: string | null | undefined;
                providerTransferId?: string | null | undefined;
            }[] | undefined;
            paidAt?: string | null | undefined;
        };
    }>;
    order(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            kind: "COLLECTION";
            status: "PENDING" | "CANCELLED" | "PAID" | "FAILED" | "PROCESSING" | "CREATED" | "EXPIRED" | "REFUNDED";
            jobPublicId: string;
            jobTitle: string;
            grossPaise: number;
            commissionPaise: number;
            netPaise: number;
            gatewayFeePaise: number;
            taxPaise: number;
            amountPaise: number;
            currency: "INR";
            allocations: {
                earningPublicId: string;
                workerPublicId: string;
                workerName: string;
                grossPaise: number;
                commissionPaise: number;
                netPaise: number;
            }[];
            createdAt: string;
            provider?: string | null | undefined;
            providerOrderId?: string | null | undefined;
            checkoutUrl?: string | null | undefined;
            failureReason?: string | null | undefined;
            payouts?: {
                publicId: string;
                status: "PENDING" | "PAID" | "FAILED" | "PROCESSING" | "REVERSED";
                amountPaise: number;
                failureReason?: string | null | undefined;
                providerTransferId?: string | null | undefined;
            }[] | undefined;
            paidAt?: string | null | undefined;
        };
    }>;
    mockConfirm(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            kind: "COLLECTION";
            status: "PENDING" | "CANCELLED" | "PAID" | "FAILED" | "PROCESSING" | "CREATED" | "EXPIRED" | "REFUNDED";
            jobPublicId: string;
            jobTitle: string;
            grossPaise: number;
            commissionPaise: number;
            netPaise: number;
            gatewayFeePaise: number;
            taxPaise: number;
            amountPaise: number;
            currency: "INR";
            allocations: {
                earningPublicId: string;
                workerPublicId: string;
                workerName: string;
                grossPaise: number;
                commissionPaise: number;
                netPaise: number;
            }[];
            createdAt: string;
            provider?: string | null | undefined;
            providerOrderId?: string | null | undefined;
            checkoutUrl?: string | null | undefined;
            failureReason?: string | null | undefined;
            payouts?: {
                publicId: string;
                status: "PENDING" | "PAID" | "FAILED" | "PROCESSING" | "REVERSED";
                amountPaise: number;
                failureReason?: string | null | undefined;
                providerTransferId?: string | null | undefined;
            }[] | undefined;
            paidAt?: string | null | undefined;
        };
    }>;
    payouts(req: AuthenticatedRequest, status?: string): Promise<{
        data: {
            publicId: string;
            status: "PENDING" | "PAID" | "FAILED" | "PROCESSING" | "REVERSED";
            amountPaise: number;
            currency: "INR";
            jobPublicId: string;
            jobTitle: string;
            earningPublicId: string;
            createdAt: string;
            providerTransferId?: string | null | undefined;
            failureReason?: string | null | undefined;
            paidAt?: string | null | undefined;
        }[];
    }>;
    webhook(provider: string, headers: Record<string, string | string[] | undefined>, body: unknown): Promise<{
        ok: true;
        duplicate?: boolean;
        ignored?: boolean;
    }>;
}
