import { PrismaService } from '../prisma/prisma.service.js';
export declare const LEDGER_ACCOUNTS: readonly ["EMPLOYER_RECEIVABLE", "PLATFORM_CLEARING", "PLATFORM_REVENUE", "WORKER_PAYABLE", "GATEWAY_FEES", "TAX_PAYABLE", "REFUND_CLEARING"];
export type LedgerAccount = (typeof LEDGER_ACCOUNTS)[number];
export type LedgerDirection = 'DEBIT' | 'CREDIT';
export interface LedgerLeg {
    account: LedgerAccount;
    direction: LedgerDirection;
    amountPaise: bigint;
}
export type LedgerSource = 'LIVE' | 'BACKFILL';
export interface PostLedgerEventInput {
    eventKey: string;
    eventType: string;
    referenceType: 'PAYMENT' | 'PAYOUT' | 'REFUND' | 'SETTLEMENT' | 'ADJUSTMENT';
    referencePublicId: string;
    occurredAt?: Date;
    currency?: string;
    source?: LedgerSource;
    metadata?: Record<string, unknown>;
    legs: LedgerLeg[];
}
export interface PostLedgerResult {
    posted: boolean;
    skipped?: 'DUPLICATE' | 'ZERO_EVENT';
    eventPublicId?: string;
}
export interface LedgerTx {
    ledgerEvent: {
        findUnique(args: {
            where: {
                eventKey: string;
            };
        }): Promise<{
            id: bigint;
            publicId: string;
        } | null>;
        create(args: {
            data: {
                eventKey: string;
                eventType: string;
                referenceType: string;
                referencePublicId: string;
                currency: string;
                debitPaise: bigint;
                creditPaise: bigint;
                entryCount: number;
                source: string;
                occurredAt: Date;
                metadata?: unknown;
            };
        }): Promise<{
            id: bigint;
            publicId: string;
        }>;
    };
    ledgerEntry: {
        createMany(args: {
            data: Array<{
                eventId: bigint;
                accountCode: string;
                direction: string;
                amountPaise: bigint;
                currency: string;
            }>;
        }): Promise<{
            count: number;
        }>;
    };
}
export interface LedgerValidation {
    debitPaise: bigint;
    creditPaise: bigint;
}
export declare function validateLegs(legs: LedgerLeg[]): LedgerValidation;
export declare function accountDelta(legs: LedgerLeg[], account: LedgerAccount): bigint;
export declare class LedgerService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    postInTransaction(tx: LedgerTx, input: PostLedgerEventInput): Promise<PostLedgerResult>;
    post(input: PostLedgerEventInput): Promise<PostLedgerResult>;
    listEvents(filter: {
        reference?: string;
        eventType?: string;
        account?: string;
        from?: Date;
        to?: Date;
        limit?: number;
        offset?: number;
    }): Promise<{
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
    getEvent(publicId: string): Promise<{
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
    }>;
}
