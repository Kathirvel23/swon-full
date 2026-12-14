import { type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DispatcherService } from '../notifications/dispatcher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerService } from '../ledger/ledger.service.js';
import { type PaymentGatewayPort } from './payment-gateway.port.js';
import { type PayoutGateDecision, type PayoutLimitVerdict } from './payout-policy.js';
export declare const PAYOUTS_PAUSED_KEY = "PAYOUTS_PAUSED";
export interface PayoutJobTx {
    payoutJob: {
        createMany(args: {
            data: {
                payoutId: bigint;
            }[];
            skipDuplicates: boolean;
        }): Promise<{
            count: number;
        }>;
    };
}
export type PayoutJobOutcome = 'DONE' | 'RETRY' | 'DEAD' | 'PARKED';
export declare class PayoutQueueService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly config;
    private readonly dispatcher;
    private readonly gateway;
    private readonly ledger;
    private readonly logger;
    private readonly workerId;
    private timer;
    private ticking;
    private stopped;
    private readonly staleLockMs;
    constructor(prisma: PrismaService, config: ConfigService, dispatcher: DispatcherService, gateway: PaymentGatewayPort, ledger: LedgerService);
    onModuleInit(): void;
    onModuleDestroy(): void;
    private get workerEnabled();
    private get intervalMs();
    private get envEnabled();
    private get maxPayoutPaise();
    private get dailyMaxPaise();
    isPaused(): Promise<boolean>;
    gate(): Promise<PayoutGateDecision>;
    enqueueInTransaction(tx: PayoutJobTx, payoutIds: bigint[]): Promise<number>;
    enqueuePayout(payoutId: bigint): Promise<void>;
    requeue(payoutId: bigint): Promise<boolean>;
    recoverStale(now?: Date): Promise<number>;
    private enqueueInTransactionless;
    tick(limit?: number): Promise<{
        claimed: number;
        done: number;
        retry: number;
        dead: number;
        parked: number;
    }>;
    private claim;
    executeOne(jobId: bigint): Promise<PayoutJobOutcome>;
    private retryOrBury;
    reserveDailyLimit(amountPaise: bigint): Promise<PayoutLimitVerdict>;
    reconcile(payoutPublicId: string): Promise<'PAID' | 'RETRYABLE' | 'UNSUPPORTED' | 'STILL_UNKNOWN'>;
    private release;
    private finishJob;
    private audit;
    private notifyWorker;
    listJobs(status?: string, limit?: number): Promise<{
        publicId: string;
        status: string;
        attempts: number;
        nextAttemptAt: string;
        lastError: string | null;
        payoutPublicId: string;
        payoutStatus: string;
        amountPaise: number;
    }[]>;
}
