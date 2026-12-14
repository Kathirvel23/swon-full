import { type AuthenticatedRequest } from '../common/guards.js';
import { type RoleChangeDecisionInput } from '@workbridge/contracts';
import { AdminService, type SanctionInput } from './admin.service.js';
export declare class AdminController {
    private readonly admin;
    constructor(admin: AdminService);
    private caller;
    stats(): Promise<{
        data: {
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
        };
    }>;
    audit(limit?: string, offset?: string, action?: string, entityType?: string, entityPublicId?: string): Promise<{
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
    accounts(query?: string, status?: string, role?: string): Promise<{
        data: {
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
        }[];
    }>;
    exportAccounts(query?: string, status?: string, role?: string): Promise<{
        data: {
            filename: string;
            rows: number;
            csv: string;
        };
    }>;
    bulkDelete(req: AuthenticatedRequest, body: {
        publicIds?: unknown;
    }): Promise<{
        data: {
            requested: number;
            deleted: number;
            refused: {
                publicId: string;
                ok: boolean;
                reason?: string;
            }[];
        };
    }>;
    analytics(days?: string): Promise<{
        data: {
            rangeDays: number;
            collectedPaise: number;
            commissionPaise: number;
            collectedCount: number;
            refundedPaise: number;
            refundedCount: number;
            payoutsPaidPaise: number;
            payoutsPaidCount: number;
            wagesApprovedPaise: number;
            wagesApprovedCount: number;
            wagesHeldPaise: number;
            wagesHeldCount: number;
            signupsByDay: {
                date: string;
                workers: number;
                employers: number;
                other: number;
            }[];
            jobsPosted: number;
            jobsPublished: number;
            jobsOpen: number;
            byCity: {
                city: string;
                jobs: number;
            }[];
            byCategory: {
                name: string;
                code: string;
                jobs: number;
            }[];
        };
    }>;
    trustSignals(): Promise<{
        data: {
            lowRatings: {
                kind: string;
                id: string;
                label: string;
                detail: string;
                phone: string;
                role: string | null;
                at: string;
                jobPublicId: string;
            }[];
            noShows: {
                kind: string;
                id: string;
                label: string;
                detail: string;
                phone: string;
                role: string | null;
                at: string;
                jobPublicId: string | null;
            }[];
            referrals: {
                kind: string;
                id: string;
                label: string;
                detail: string;
                phone: string;
                role: string | null;
                at: string;
                jobPublicId: string | null;
            }[];
        };
    }>;
    dismissSignal(req: AuthenticatedRequest, body: {
        kind?: string;
        publicId?: string;
        note?: string;
    }): Promise<{
        data: {
            kind: string;
            publicId: string;
            dismissed: boolean;
        };
    }>;
    broadcastPreview(body: {
        audience?: string;
        city?: string;
        role?: string;
    }): Promise<{
        data: {
            audience: string;
            city: string | null;
            role: string | null;
            recipients: number;
            workers: number;
            employers: number;
            sample: string[];
            cap: number;
        };
    }>;
    broadcast(req: AuthenticatedRequest, body: Record<string, unknown>): Promise<{
        data: {
            sent: number;
            audience: string;
            city: string | null;
            role: string | null;
        };
    }>;
    accountDetail(publicId: string): Promise<{
        data: {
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
        };
    }>;
    sanction(req: AuthenticatedRequest, publicId: string, body: SanctionInput): Promise<{
        data: {
            publicId: string;
            status: string;
            sanction: {
                type: "WARN" | "SUSPEND" | "BAN";
                reason: string;
            };
        };
    }>;
    deleteAccount(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            phoneReleased: boolean;
            alreadyDeleted: boolean;
        };
    }>;
    jobs(status?: string, hidden?: string, query?: string): Promise<{
        data: {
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
        }[];
    }>;
    hide(req: AuthenticatedRequest, publicId: string, body: {
        reason?: string;
    }): Promise<{
        data: {
            publicId: string;
            hidden: boolean;
        };
    }>;
    restore(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            hidden: boolean;
        };
    }>;
    payments(): Promise<{
        data: {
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
        };
    }>;
    releaseHold(req: AuthenticatedRequest, publicId: string, body: {
        reason?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: "APPROVED";
        };
    }>;
    config(): Promise<{
        data: {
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
        };
    }>;
    paymentOrders(limit?: string, offset?: string, status?: string, jobPublicId?: string, reference?: string, from?: string, to?: string): Promise<{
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
    paymentOrder(publicId: string): Promise<{
        data: {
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
        };
    }>;
    refundOrder(req: AuthenticatedRequest, publicId: string, body: {
        reason?: string;
    }): Promise<{
        data: {
            publicId: string;
            kind: "COLLECTION";
            status: "FAILED" | "PENDING" | "PAID" | "REFUNDED" | "CANCELLED" | "PROCESSING" | "CREATED" | "EXPIRED";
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
                status: "FAILED" | "PENDING" | "REVERSED" | "PAID" | "PROCESSING";
                amountPaise: number;
                failureReason?: string | null | undefined;
                providerTransferId?: string | null | undefined;
            }[] | undefined;
            paidAt?: string | null | undefined;
        };
    }>;
    paymentPayouts(limit?: string, offset?: string, status?: string, jobPublicId?: string): Promise<{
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
    retryPayout(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            retried: boolean;
        };
    }>;
    failPayout(req: AuthenticatedRequest, publicId: string, body: {
        reason?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
        };
    }>;
    reversePayout(req: AuthenticatedRequest, publicId: string, body: {
        reason?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
        };
    }>;
    payoutJobs(status?: string, limit?: string): Promise<{
        data: {
            publicId: string;
            status: string;
            attempts: number;
            nextAttemptAt: string;
            lastError: string | null;
            payoutPublicId: string;
            payoutStatus: string;
            amountPaise: number;
        }[];
        meta: {
            gate: import("../payments/payout-policy.js").PayoutGateDecision;
        };
    }>;
    pausePayouts(req: AuthenticatedRequest, body: {
        paused?: boolean;
        reason?: string;
    }): Promise<{
        data: {
            paused: boolean;
            gate: import("../payments/payout-policy.js").PayoutGateDecision;
        };
    }>;
    reconcilePayout(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            outcome: "PAID" | "RETRYABLE" | "UNSUPPORTED" | "STILL_UNKNOWN";
        };
    }>;
    reconcileRefund(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            publicId: string;
            outcome: "REFUNDED" | "RETRYABLE" | "UNSUPPORTED" | "STILL_UNKNOWN";
        };
    }>;
    configSet(req: AuthenticatedRequest, key: string, body: {
        value?: unknown;
    }): Promise<{
        data: {
            key: string;
            valueJson: import("@prisma/client/runtime/client").JsonValue;
            version: number;
            updatedAt: string;
        };
    }>;
    roleChanges(): Promise<{
        data: {
            publicId: string;
            fromRole: string;
            toRole: string;
            reason: string;
            workType: string | null;
            status: string;
            createdAt: string;
            account: {
                publicId: string;
                phone: string;
                role: string | null;
                status: string;
                name: string | null;
                city: string | null;
                targetProfileReady: boolean;
                blocked: boolean;
            };
        }[];
    }>;
    decideRoleChange(req: AuthenticatedRequest, publicId: string, body: RoleChangeDecisionInput): Promise<{
        data: {
            publicId: string;
            status: "REJECTED" | "APPROVED";
        };
    }>;
}
