import { type AuthenticatedRequest } from '../common/guards.js';
import { AdjustmentService } from '../ledger/adjustment.service.js';
import { LedgerBackfillService } from '../ledger/ledger-backfill.service.js';
import { LedgerIntegrityService } from '../ledger/ledger-integrity.service.js';
import { LedgerService } from '../ledger/ledger.service.js';
import { SettlementService } from '../reconciliation/settlement.service.js';
import { FinancialPeriodService } from './financial-period.service.js';
import { OpsAlertService } from './ops-alert.service.js';
export declare class FinanceController {
    private readonly ledger;
    private readonly integrity;
    private readonly backfill;
    private readonly settlements;
    private readonly adjustments;
    private readonly periods;
    private readonly alerts;
    constructor(ledger: LedgerService, integrity: LedgerIntegrityService, backfill: LedgerBackfillService, settlements: SettlementService, adjustments: AdjustmentService, periods: FinancialPeriodService, alerts: OpsAlertService);
    listLedger(reference?: string, eventType?: string, account?: string, from?: string, to?: string, limit?: string, offset?: string): Promise<{
        data: {
            publicId: string;
            eventType: string;
            referenceType: string;
            referencePublicId: string;
            currency: string;
            debitPaise: string;
            creditPaise: string;
            balanced: boolean;
            source: string;
            occurredAt: string;
            postedAt: string;
            entries: {
                publicId: string;
                accountCode: string;
                direction: string;
                amountPaise: string;
                currency: string;
            }[];
        }[];
        meta: {
            total: number;
            limit: number;
            offset: number;
        };
    }>;
    getLedgerEvent(publicId: string): Promise<{
        data: {
            publicId: string;
            eventKey: string;
            eventType: string;
            referenceType: string;
            referencePublicId: string;
            currency: string;
            debitPaise: string;
            creditPaise: string;
            entryCount: number;
            balanced: boolean;
            source: string;
            occurredAt: string;
            postedAt: string;
            metadata: import("@prisma/client/runtime/client").JsonValue;
            entries: {
                publicId: string;
                accountCode: string;
                direction: string;
                amountPaise: string;
                currency: string;
                createdAt: string;
            }[];
        };
    }>;
    latestIntegrity(): Promise<{
        data: {
            publicId: string;
            status: string;
            issueCount: number;
            eventsChecked: number;
            from: string | null;
            to: string | null;
            checkedAt: string;
            report: import("@prisma/client/runtime/client").JsonValue;
        } | null;
    }>;
    runIntegrity(req: AuthenticatedRequest, body?: {
        dryRun?: boolean;
        from?: string;
        to?: string;
    }): Promise<{
        data: {
            durationMs: number;
            source: "MANUAL" | "CRON" | "API";
            checkedAt: string;
            from: string | null;
            to: string | null;
            dryRun: boolean;
            eventsChecked: number;
            issueCount: number;
            issues: Record<string, unknown>[];
            missingLedgerEvents: Record<string, unknown>[];
        } | {
            skipped: true;
            reason: string;
            checkedAt: string;
            eventsChecked: number;
            issueCount: number;
            issues: never[];
            missingLedgerEvents: never[];
        };
    }>;
    runBackfill(body?: {
        dryRun?: boolean;
        limit?: number;
    }): Promise<{
        data: {
            dryRun: boolean;
            scanned: {
                collections: number;
                manualSettlements: number;
                payouts: number;
                refunds: number;
            };
            wouldPost: number;
            posted: number;
            alreadyPresent: number;
            unmappable: {
                type: string;
                publicId: string;
                reason: string;
            }[];
        };
    }>;
    importSettlement(req: AuthenticatedRequest, body: {
        provider?: string;
        csv?: string;
        fileName?: string;
    }): Promise<{
        data: {
            duplicate: true;
            batch: {
                publicId: string;
                provider: string;
                providerSettlementId: string;
                settlementDate: string;
                utr: string | null;
                currency: string;
                grossPaise: string;
                feePaise: string;
                taxPaise: string;
                netPaise: string;
                itemCount: number;
                status: string;
                importedAt: string;
            };
            message: string;
            counts?: undefined;
        } | {
            duplicate: false;
            batch: {
                publicId: string;
                provider: string;
                providerSettlementId: string;
                settlementDate: string;
                utr: string | null;
                currency: string;
                grossPaise: string;
                feePaise: string;
                taxPaise: string;
                netPaise: string;
                itemCount: number;
                status: string;
                importedAt: string;
            };
            counts: Record<string, number>;
            message?: undefined;
        };
    }>;
    reconciliationSummary(from?: string, to?: string): Promise<{
        data: {
            range: {
                from: string | null;
                to: string | null;
            };
            internal: {
                collections: number;
                grossPaise: string;
                commissionPaise: string;
                payouts: number;
                payoutsPaise: string;
                refunds: number;
                refundsPaise: string;
            };
            provider: {
                batches: number;
                grossPaise: string;
                feePaise: string;
                taxPaise: string;
                netPaise: string;
            };
            items: {
                total: number;
                byStatus: Record<string, number>;
                matched: number;
                exceptions: number;
                unmatchedProvider: number;
                unresolved: number;
            };
            unmatchedInternal: number;
            lastImport: {
                publicId: string;
                provider: string;
                providerSettlementId: string;
                settlementDate: string;
                utr: string | null;
                currency: string;
                grossPaise: string;
                feePaise: string;
                taxPaise: string;
                netPaise: string;
                itemCount: number;
                status: string;
                importedAt: string;
            } | null;
        };
    }>;
    reconciliationItems(status?: string, batch?: string, limit?: string, offset?: string): Promise<{
        data: {
            publicId: string;
            status: string;
            providerTransactionId: string;
            grossPaise: string;
            feePaise: string;
            taxPaise: string;
            netPaise: string;
            currency: string;
            matchedPublicId: string | null;
            discrepancyNote: string | null;
            resolvedStatus: string | null;
            resolvedAt: string | null;
            batch: {
                publicId: string;
                provider: string;
                settlementDate: string;
            };
        }[];
        meta: {
            total: number;
            limit: number;
            offset: number;
        };
    }>;
    reconciliationItem(publicId: string): Promise<{
        data: {
            provider: {
                publicId: string;
                status: string;
                providerTransactionId: string;
                grossPaise: string;
                feePaise: string;
                taxPaise: string;
                netPaise: string;
                currency: string;
                utr: string | null;
                discrepancyNote: string | null;
                resolution: {
                    status: string;
                    note: string | null;
                    at: string | null;
                } | null;
            };
            batch: {
                publicId: string;
                provider: string;
                providerSettlementId: string;
                settlementDate: string;
                utr: string | null;
                currency: string;
                grossPaise: string;
                feePaise: string;
                taxPaise: string;
                netPaise: string;
                itemCount: number;
                status: string;
                importedAt: string;
            };
            internal: {
                publicId: string;
                status: string;
                kind: string;
                amountPaise: string;
                commissionPaise: string;
                gatewayFeePaise: string;
                taxPaise: string;
                providerPaymentId: string | null;
                reference: string;
                paidAt: string | null;
                job: {
                    publicId: string;
                    title: string;
                } | null;
            } | null;
        };
    }>;
    resolveItem(req: AuthenticatedRequest, publicId: string, body: {
        resolution?: string;
        note?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
            resolution: string;
            note: string;
        };
    }>;
    overview(from?: string, to?: string): Promise<{
        data: {
            range: {
                from: string | null;
                to: string | null;
            };
            collections: {
                count: number;
                grossPaise: string;
                commissionPaise: string;
            };
            refunds: {
                count: number;
                amountPaise: string;
            };
            payouts: {
                totalPaise: string;
                byStatus: Record<string, {
                    count: number;
                    paise: string;
                }>;
            };
            workerPayable: {
                count: number;
                paise: string;
            };
            ledgerBalances: {
                clearingPaise: string;
                receivablesPaise: string;
                revenuePaise: string;
                payablesPaise: string;
            };
            exceptions: {
                openAlerts: number;
                deadPayoutJobs: number;
                integrity: {
                    status: string;
                    issueCount: number;
                    checkedAt: string;
                } | null;
            };
            alerts: {
                code: string;
                severity: string;
                summary: string;
                occurrences: number;
                lastSeenAt: string;
            }[];
            disclaimer: string;
        };
    }>;
    listPeriods(): Promise<{
        data: {
            publicId: string;
            periodKey: string;
            status: string;
            integrityStatus: string | null;
            closedAt: string | null;
            reviewedAt: string | null;
        }[];
    }>;
    period(periodKey: string, live?: string): Promise<{
        data: import("./financial-period.service.js").PeriodReport;
    }>;
    periodCsv(periodKey: string): Promise<string>;
    reviewPeriod(req: AuthenticatedRequest, periodKey: string): Promise<{
        data: {
            publicId: string;
            periodKey: string;
            status: string;
        };
    }>;
    closePeriod(req: AuthenticatedRequest, periodKey: string): Promise<{
        data: {
            publicId: string;
            periodKey: string;
            status: string;
            idempotent: boolean;
        };
    }>;
    listAdjustments(status?: string): Promise<{
        data: {
            publicId: string;
            type: string;
            amountPaise: string;
            currency: string;
            debitAccount: string;
            creditAccount: string;
            referenceType: string;
            referencePublicId: string;
            reason: string;
            status: string;
            requiresApproval: boolean;
            requestedBy: string;
            approvedBy: string | null;
            ledgerEventPublicId: string | null;
            reversalEventPublicId: string | null;
            createdAt: string;
            postedAt: string | null;
        }[];
    }>;
    requestAdjustment(req: AuthenticatedRequest, body: {
        type?: string;
        amountPaise?: string | number;
        referenceType?: string;
        referencePublicId?: string;
        reason?: string;
        idempotencyKey?: string;
    }): Promise<{
        data: {
            duplicate: true;
            adjustment: {
                publicId: string;
                type: string;
                amountPaise: string;
                currency: string;
                debitAccount: string;
                creditAccount: string;
                referenceType: string;
                referencePublicId: string;
                reason: string;
                status: string;
                requiresApproval: boolean;
                requestedBy: string;
                approvedBy: string | null;
                ledgerEventPublicId: string | null;
                reversalEventPublicId: string | null;
                createdAt: string;
                postedAt: string | null;
            };
        } | {
            duplicate: false;
            adjustment: {
                publicId: string;
                type: string;
                amountPaise: string;
                currency: string;
                debitAccount: string;
                creditAccount: string;
                referenceType: string;
                referencePublicId: string;
                reason: string;
                status: string;
                requiresApproval: boolean;
                requestedBy: string;
                approvedBy: string | null;
                ledgerEventPublicId: string | null;
                reversalEventPublicId: string | null;
                createdAt: string;
                postedAt: string | null;
            };
        };
    }>;
    approveAdjustment(req: AuthenticatedRequest, publicId: string, body?: {
        note?: string;
    }): Promise<{
        data: {
            publicId: string;
            type: string;
            amountPaise: string;
            currency: string;
            debitAccount: string;
            creditAccount: string;
            referenceType: string;
            referencePublicId: string;
            reason: string;
            status: string;
            requiresApproval: boolean;
            requestedBy: string;
            approvedBy: string | null;
            ledgerEventPublicId: string | null;
            reversalEventPublicId: string | null;
            createdAt: string;
            postedAt: string | null;
        };
    }>;
    rejectAdjustment(req: AuthenticatedRequest, publicId: string, body?: {
        note?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
        };
    }>;
    reverseAdjustment(req: AuthenticatedRequest, publicId: string, body?: {
        reason?: string;
    }): Promise<{
        data: {
            publicId: string;
            status: string;
            eventPublicId: string | null;
        };
    }>;
    opsAlerts(status?: string): Promise<{
        data: {
            publicId: string;
            code: string;
            severity: string;
            status: string;
            summary: string;
            occurrences: number;
            firstSeenAt: string;
            lastSeenAt: string;
            resolvedAt: string | null;
            payload: import("@prisma/client/runtime/client").JsonValue;
        }[];
    }>;
    schedule(): Promise<{
        data: {
            mode: string;
            note: string;
            expectedCron: string;
        };
    }>;
}
