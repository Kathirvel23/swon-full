import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerService } from '../ledger/ledger.service.js';
export declare class SettlementService {
    private readonly prisma;
    private readonly ledger;
    private readonly logger;
    constructor(prisma: PrismaService, ledger: LedgerService);
    importSettlement(input: {
        provider: string;
        csv: string;
        fileName?: string;
        actorAccountId: bigint;
    }): Promise<{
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
    }>;
    summary(input?: {
        from?: Date;
        to?: Date;
    }): Promise<{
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
    }>;
    listItems(filter: {
        status?: string;
        batchPublicId?: string;
        limit?: number;
        offset?: number;
    }): Promise<{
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
    getItem(publicId: string): Promise<{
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
    }>;
    resolve(actorAccountId: bigint, itemPublicId: string, input: {
        resolution: string;
        note: string;
    }): Promise<{
        publicId: string;
        status: string;
        resolution: string;
        note: string;
    }>;
    private batchDto;
}
