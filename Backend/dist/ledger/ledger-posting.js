export const EVENT = {
    COLLECTION_CONFIRMED: 'COLLECTION_CONFIRMED',
    MANUAL_SETTLEMENT: 'MANUAL_SETTLEMENT',
    PAYOUT_PAID: 'PAYOUT_PAID',
    PAYOUT_REVERSED: 'PAYOUT_REVERSED',
    REFUND_SUCCEEDED: 'REFUND_SUCCEEDED',
    SETTLEMENT_FEES: 'SETTLEMENT_FEES_BOOKED',
};
export const eventKeys = {
    collectionConfirmed: (txnPublicId) => `${EVENT.COLLECTION_CONFIRMED}:${txnPublicId}`,
    manualSettlement: (txnPublicId) => `${EVENT.MANUAL_SETTLEMENT}:${txnPublicId}`,
    payoutPaid: (payoutPublicId) => `${EVENT.PAYOUT_PAID}:${payoutPublicId}`,
    payoutReversed: (payoutPublicId) => `${EVENT.PAYOUT_REVERSED}:${payoutPublicId}`,
    refundSucceeded: (txnPublicId) => `${EVENT.REFUND_SUCCEEDED}:${txnPublicId}`,
    settlementFees: (batchPublicId) => `${EVENT.SETTLEMENT_FEES}:${batchPublicId}`,
};
const leg = (account, direction, amountPaise) => ({ account, direction, amountPaise });
export function collectionConfirmedLegs(input) {
    const net = input.grossPaise - input.commissionPaise;
    return [
        leg('PLATFORM_CLEARING', 'DEBIT', input.grossPaise),
        leg('WORKER_PAYABLE', 'CREDIT', net),
        leg('PLATFORM_REVENUE', 'CREDIT', input.commissionPaise),
    ];
}
export function manualSettlementLegs(input) {
    return [
        leg('EMPLOYER_RECEIVABLE', 'DEBIT', input.commissionPaise),
        leg('PLATFORM_REVENUE', 'CREDIT', input.commissionPaise),
    ];
}
export function payoutPaidLegs(input) {
    return [
        leg('WORKER_PAYABLE', 'DEBIT', input.netPaise),
        leg('PLATFORM_CLEARING', 'CREDIT', input.netPaise),
    ];
}
export function payoutReversedLegs(input) {
    return [
        leg('PLATFORM_CLEARING', 'DEBIT', input.netPaise),
        leg('WORKER_PAYABLE', 'CREDIT', input.netPaise),
    ];
}
export function refundSucceededLegs(input) {
    return [
        leg('WORKER_PAYABLE', 'DEBIT', input.grossPaise - input.commissionPaise),
        leg('PLATFORM_REVENUE', 'DEBIT', input.commissionPaise),
        leg('PLATFORM_CLEARING', 'CREDIT', input.grossPaise),
    ];
}
export function settlementFeeLegs(input) {
    const total = input.feePaise + input.taxPaise;
    return [
        leg('GATEWAY_FEES', 'DEBIT', input.feePaise),
        leg('TAX_PAYABLE', 'DEBIT', input.taxPaise),
        leg('PLATFORM_CLEARING', 'CREDIT', total),
    ];
}
//# sourceMappingURL=ledger-posting.js.map