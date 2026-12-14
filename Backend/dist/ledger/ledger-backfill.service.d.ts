import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerService } from './ledger.service.js';
export declare class LedgerBackfillService {
    private readonly prisma;
    private readonly ledger;
    private readonly logger;
    constructor(prisma: PrismaService, ledger: LedgerService);
    backfill(input?: {
        dryRun?: boolean;
        limit?: number;
    }): Promise<{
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
        unmappable: Array<{
            type: string;
            publicId: string;
            reason: string;
        }>;
    }>;
}
