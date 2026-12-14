import { PrismaService } from '../prisma/prisma.service.js';
export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM';
export declare class OpsAlertService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    raise(input: {
        code: string;
        dedupeKey: string;
        summary: string;
        severity?: AlertSeverity;
        payload?: Record<string, unknown>;
    }): Promise<{
        notified: boolean;
        publicId: string;
    }>;
    resolveClear(activeCodes: string[], codePrefix?: string): Promise<number>;
    list(status?: string): Promise<{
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
    }[]>;
}
