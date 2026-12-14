import { OpsAlertService } from '../finance/ops-alert.service.js';
import { RunLockService } from '../finance/ops-run-lock.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
export declare class LedgerIntegrityService {
    private readonly prisma;
    private readonly lock?;
    private readonly alerts?;
    private readonly logger;
    constructor(prisma: PrismaService, lock?: RunLockService | undefined, alerts?: OpsAlertService | undefined);
    run(input?: {
        from?: Date;
        to?: Date;
        dryRun?: boolean;
        actorAccountId?: bigint;
        source?: 'MANUAL' | 'CRON' | 'API';
        alerts?: boolean;
    }): Promise<{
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
    }>;
    private runLocked;
    private findMissingEntries;
    latest(): Promise<{
        publicId: string;
        status: string;
        issueCount: number;
        eventsChecked: number;
        from: string | null;
        to: string | null;
        checkedAt: string;
        report: import("@prisma/client/runtime/client").JsonValue;
    } | null>;
}
