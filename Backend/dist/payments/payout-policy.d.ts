export declare const payoutIdempotencyKey: (payoutPublicId: string) => string;
export declare const payoutAttemptKey: (payoutPublicId: string, attemptNo: number) => string;
export declare const refundIdempotencyKey: (transactionPublicId: string) => string;
export declare const PAYOUT_MAX_ATTEMPTS = 5;
export declare const payoutBackoffMs: (attempt: number) => number;
export interface PayoutLimitInput {
    amountPaise: bigint;
    dayTotalPaise: bigint;
    maxPayoutPaise: bigint;
    dailyMaxPaise: bigint;
}
export type PayoutLimitVerdict = {
    ok: true;
} | {
    ok: false;
    code: 'AMOUNT_INVALID' | 'PER_PAYOUT_LIMIT' | 'DAILY_LIMIT';
    reason: string;
};
export declare function checkPayoutLimits(input: PayoutLimitInput): PayoutLimitVerdict;
export interface PayoutGateInput {
    envEnabled: boolean;
    paused: boolean;
    providerAvailable: boolean;
}
export type PayoutGateDecision = 'RUN' | 'PAUSED' | 'PROVIDER_OFF';
export declare function payoutGate(input: PayoutGateInput): PayoutGateDecision;
export declare const isAmbiguousPayout: (status: "PAID" | "FAILED" | "PROCESSING") => boolean;
