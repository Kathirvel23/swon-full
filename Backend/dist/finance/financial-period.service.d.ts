import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerIntegrityService } from '../ledger/ledger-integrity.service.js';
export interface PeriodReport {
    periodKey: string;
    startAt: string;
    endAt: string;
    timezone: 'Asia/Kolkata';
    generatedAt: string;
    status: 'DRAFT' | 'REVIEWED' | 'CLOSED';
    source: 'LIVE' | 'SNAPSHOT';
    accounts: Array<{
        accountCode: string;
        openingPaise: string;
        debitPaise: string;
        creditPaise: string;
        closingPaise: string;
    }>;
    trialBalance: {
        debitPaise: string;
        creditPaise: string;
        balanced: boolean;
        closingSumPaise: string;
    };
    exceptions: {
        openAlerts: number;
        unresolvedSettlementItems: number;
        unmatchedInternalCollections: number;
        integrationIssues: number;
        deadPayoutJobs: number;
    };
    integrity: {
        status: 'OK' | 'ISSUES' | 'UNKNOWN';
        issueCount: number;
    };
    provenance: {
        ledgerEvents: number;
        ledgerEntries: number;
        closedBy?: string | null;
        closedAt?: string | null;
    };
}
export declare class FinancialPeriodService {
    private readonly prisma;
    private readonly integrity;
    constructor(prisma: PrismaService, integrity: LedgerIntegrityService);
    periodBounds(periodKey: string): {
        startAt: Date;
        endAt: Date;
    };
    currentPeriodKey(now?: Date): string;
    report(periodKey: string, options?: {
        live?: boolean;
        skipIntegrity?: boolean;
    }): Promise<PeriodReport>;
    review(actorAccountId: bigint, periodKey: string): Promise<{
        publicId: string;
        periodKey: string;
        status: string;
    }>;
    close(actorAccountId: bigint, periodKey: string): Promise<{
        publicId: string;
        periodKey: string;
        status: string;
        idempotent: boolean;
    }>;
    list(): Promise<{
        publicId: string;
        periodKey: string;
        status: string;
        integrityStatus: string | null;
        closedAt: string | null;
        reviewedAt: string | null;
    }[]>;
    csv(periodKey: string): Promise<string>;
    overview(input?: {
        from?: Date;
        to?: Date;
    }): Promise<{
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
    }>;
    private upsertPeriod;
    private audit;
}
