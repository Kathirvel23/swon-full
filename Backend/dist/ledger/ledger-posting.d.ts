import type { LedgerLeg } from './ledger.service.js';
export declare const EVENT: {
    readonly COLLECTION_CONFIRMED: "COLLECTION_CONFIRMED";
    readonly MANUAL_SETTLEMENT: "MANUAL_SETTLEMENT";
    readonly PAYOUT_PAID: "PAYOUT_PAID";
    readonly PAYOUT_REVERSED: "PAYOUT_REVERSED";
    readonly REFUND_SUCCEEDED: "REFUND_SUCCEEDED";
    readonly SETTLEMENT_FEES: "SETTLEMENT_FEES_BOOKED";
};
export type LedgerEventType = (typeof EVENT)[keyof typeof EVENT];
export declare const eventKeys: {
    collectionConfirmed: (txnPublicId: string) => string;
    manualSettlement: (txnPublicId: string) => string;
    payoutPaid: (payoutPublicId: string) => string;
    payoutReversed: (payoutPublicId: string) => string;
    refundSucceeded: (txnPublicId: string) => string;
    settlementFees: (batchPublicId: string) => string;
};
export declare function collectionConfirmedLegs(input: {
    grossPaise: bigint;
    commissionPaise: bigint;
}): LedgerLeg[];
export declare function manualSettlementLegs(input: {
    commissionPaise: bigint;
}): LedgerLeg[];
export declare function payoutPaidLegs(input: {
    netPaise: bigint;
}): LedgerLeg[];
export declare function payoutReversedLegs(input: {
    netPaise: bigint;
}): LedgerLeg[];
export declare function refundSucceededLegs(input: {
    grossPaise: bigint;
    commissionPaise: bigint;
}): LedgerLeg[];
export declare function settlementFeeLegs(input: {
    feePaise: bigint;
    taxPaise: bigint;
}): LedgerLeg[];
