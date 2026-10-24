import { DispatcherService } from '../notifications/dispatcher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Phase1PaymentsService } from '../payments/phase1-payments.service.js';
interface Caller {
    accountId: bigint;
    role: 'worker' | 'employer' | 'admin' | null;
}
export type SanctionInput = {
    type: 'WARN' | 'SUSPEND' | 'BAN';
    reason: string;
};
export declare class AdminService {
    private readonly prisma;
    private readonly dispatcher;
    private readonly phase1;
    constructor(prisma: PrismaService, dispatcher: DispatcherService, phase1: Phase1PaymentsService);
    stats(): Promise<{
        accounts: number;
        workers: number;
        employers: number;
        suspended: number;
        openJobs: number;
        hiddenJobs: number;
        openComplaints: number;
        pendingKyc: number;
        unpaidEarnings: number;
        heldEarnings: number;
    }>;
    auditList(q: {
        limit?: string;
        offset?: string;
        action?: string;
        entityType?: string;
        entityPublicId?: string;
    }): Promise<{
        data: {
            id: string;
            at: string;
            action: string;
            entityType: string;
            entityPublicId: string;
            actorRole: string | null;
            actor: {
                publicId: string;
                role: string | null;
                phone: string;
            } | null;
            requestId: string | null;
            beforeJson: string | number | boolean | import("@prisma/client/runtime/client").JsonObject | import("@prisma/client/runtime/client").JsonArray | null;
            afterJson: string | number | boolean | import("@prisma/client/runtime/client").JsonObject | import("@prisma/client/runtime/client").JsonArray | null;
        }[];
        meta: {
            count: number;
            limit: number;
            offset: number;
        };
    }>;
    searchAccounts(query?: string, status?: string, role?: string): Promise<{
        publicId: string;
        phone: string;
        role: string | null;
        status: string;
        createdAt: string;
        lastLoginAt: string | null;
        name: string | null;
        activeSanctions: {
            type: string;
            reason: string;
            createdAt: string;
        }[];
    }[]>;
    accountDetail(publicId: string): Promise<{
        publicId: string;
        phone: string;
        role: string | null;
        status: string;
        createdAt: string;
        lastLoginAt: string | null;
        phoneVerifiedAt: string | null;
        name: string | null;
        activeSessions: number;
        sanctions: {
            type: string;
            reason: string;
            startsAt: string;
            endsAt: string | null;
            liftedAt: string | null;
            createdAt: string;
        }[];
        recentAudit: {
            at: string;
            action: string;
            entityType: string;
        }[];
    }>;
    sanction(caller: Caller, publicId: string, input: SanctionInput): Promise<{
        publicId: string;
        status: string;
        sanction: {
            type: "WARN" | "SUSPEND" | "BAN";
            reason: string;
        };
    }>;
    resetAccount(caller: Caller, publicId: string): Promise<{
        publicId: string;
        phoneReleased: boolean;
        alreadyDeleted: boolean;
    }>;
    jobsList(q: {
        status?: string;
        hidden?: string;
        query?: string;
    }): Promise<{
        publicId: string;
        title: string;
        city: string;
        status: string;
        headcountRequired: number;
        hiredCount: number;
        applicationCount: number;
        payAmountPaise: string;
        payType: string;
        employerName: string;
        hiddenAt: string | null;
        hiddenReason: string | null;
        startsOn: string;
        createdAt: string;
    }[]>;
    hideJob(caller: Caller, publicId: string, reason: string): Promise<{
        publicId: string;
        hidden: boolean;
    }>;
    restoreJob(caller: Caller, publicId: string): Promise<{
        publicId: string;
        hidden: boolean;
    }>;
    paymentsOverview(): Promise<{
        metrics: {
            collectionsCount: number;
            collectedPaise: string;
            commissionPaise: string;
            workerAllocationsPaise: string;
            outstandingPayoutsPaise: string;
            paidPayoutsPaise: string;
            failedPayoutsPaise: string;
            refundedPaise: string;
            refundsCount: number;
            payoutCounts: {
                [k: string]: number;
            };
            reconciliationDifferencePaise: string;
        };
        awaitingPayment: {
            publicId: string;
            amountPaise: string;
            status: string;
            job: {
                publicId: string;
                title: string;
            };
            workerFullName: string;
            holdComplaint: {
                publicId: string;
                type: string;
                status: string;
            } | null;
            approvedAt: string | null;
            updatedAt: string;
        }[];
        onHold: {
            publicId: string;
            amountPaise: string;
            status: string;
            job: {
                publicId: string;
                title: string;
            };
            workerFullName: string;
            holdComplaint: {
                publicId: string;
                type: string;
                status: string;
            } | null;
            approvedAt: string | null;
            updatedAt: string;
        }[];
        recentTransactions: {
            publicId: string;
            status: string;
            amountPaise: string;
            reference: string;
            paidAt: string | null;
            createdAt: string;
            earnings: {
                earningPublicId: string;
                status: string;
            }[];
        }[];
    }>;
    releaseHold(caller: Caller, earningPublicId: string, reason: string): Promise<{
        publicId: string;
        status: "APPROVED";
    }>;
    configList(): Promise<{
        flags: {
            key: string;
            valueJson: import("@prisma/client/runtime/client").JsonValue;
            scope: string;
            version: number;
            updatedAt: string;
        }[];
        matchWeights: {
            version: number;
            weights: {
                readonly proximity: 25;
                readonly skill: 25;
                readonly reliability: 15;
                readonly rating: 15;
                readonly recency: 10;
                readonly availability: 5;
                readonly overlap: 5;
            };
        };
    }>;
    configSet(caller: Caller, key: string, value: unknown): Promise<{
        key: string;
        valueJson: import("@prisma/client/runtime/client").JsonValue;
        version: number;
        updatedAt: string;
    }>;
    private listWindow;
    paymentsOrders(q: {
        limit?: number;
        offset?: number;
        status?: string;
        jobPublicId?: string;
        reference?: string;
        from?: string;
        to?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
            jobPublicId: string | null;
            jobTitle: string | null;
            grossPaise: string;
            commissionPaise: string;
            netPaise: string;
            gatewayFeePaise: string;
            taxPaise: string;
            amountPaise: string;
            reference: string;
            provider: string | null;
            providerOrderId: string | null;
            failureReason: string | null;
            payouts: number;
            refund: {
                publicId: string;
                status: string;
            } | null;
            createdAt: string;
            paidAt: string | null;
        }[];
        meta: {
            total: number;
            take: number;
            skip: number;
            next: number | null;
        };
    }>;
    paymentOrderDetail(publicId: string): Promise<{
        publicId: string;
        kind: string;
        status: string;
        jobPublicId: string | null;
        jobTitle: string | null;
        grossPaise: string;
        commissionPaise: string;
        netPaise: string;
        amountPaise: string;
        gatewayFeePaise: string;
        taxPaise: string;
        currency: string;
        reference: string;
        provider: string | null;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        failureReason: string | null;
        recordedBy: {
            publicId: string;
            phone: string;
        } | null;
        allocations: {
            earningPublicId: string;
            earningStatus: string;
            workerPublicId: string;
            workerName: string;
            grossPaise: string;
            commissionPaise: string;
            netPaise: string;
        }[];
        payouts: {
            publicId: string;
            status: string;
            amountPaise: string;
            workerPublicId: string;
            workerName: string;
            providerTransferId: string | null;
            attempts: number;
            failureReason: string | null;
            createdAt: string;
            paidAt: string | null;
        }[];
        refund: {
            publicId: string;
            status: string;
            amountPaise: string;
            reason: string;
            providerRefundId: string | null;
            createdAt: string;
        } | null;
        createdAt: string;
        paidAt: string | null;
    }>;
    paymentsPayouts(q: {
        limit?: number;
        offset?: number;
        status?: string;
        jobPublicId?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
            amountPaise: string;
            workerPublicId: string;
            workerName: string;
            earningPublicId: string;
            orderPublicId: string;
            jobPublicId: string | null;
            jobTitle: string | null;
            providerTransferId: string | null;
            attempts: number;
            failureReason: string | null;
            createdAt: string;
            paidAt: string | null;
        }[];
        meta: {
            total: number;
            take: number;
            skip: number;
            next: number | null;
        };
    }>;
    refundOrder(caller: Caller, orderPublicId: string, reason: string): Promise<{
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
    }>;
    retryPayout(caller: Caller, payoutPublicId: string): Promise<{
        publicId: string;
        retried: boolean;
    }>;
    forceFailPayout(caller: Caller, payoutPublicId: string, reason: string): Promise<{
        publicId: string;
        status: string;
    }>;
}
export {};
