import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerService, type LedgerAccount } from './ledger.service.js';
export declare const ADJUSTMENT_TYPES: {
    readonly EMPLOYER_RECEIVABLE_COLLECTED: {
        readonly debit: LedgerAccount;
        readonly credit: LedgerAccount;
        readonly description: "Commission owed from an off-platform settlement was received";
    };
};
export type AdjustmentType = keyof typeof ADJUSTMENT_TYPES;
export declare const ADJUSTMENT_TYPE_NAMES: AdjustmentType[];
export declare class AdjustmentService {
    private readonly prisma;
    private readonly config;
    private readonly ledger;
    private readonly logger;
    constructor(prisma: PrismaService, config: ConfigService, ledger: LedgerService);
    private get approvalThreshold();
    private get maxAdjustment();
    request(actorAccountId: bigint, input: {
        type: string;
        amountPaise: string | number;
        referenceType?: string;
        referencePublicId: string;
        reason: string;
        idempotencyKey: string;
    }): Promise<{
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
    }>;
    approve(actorAccountId: bigint, publicId: string, note: string): Promise<{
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
    }>;
    reject(actorAccountId: bigint, publicId: string, note: string): Promise<{
        publicId: string;
        status: string;
    }>;
    reverse(actorAccountId: bigint, publicId: string, reason: string): Promise<{
        publicId: string;
        status: string;
        eventPublicId: string | null;
    }>;
    list(status?: string): Promise<{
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
    }[]>;
    private post;
    private assertPeriodOpen;
    private parseAmount;
    private dto;
}
