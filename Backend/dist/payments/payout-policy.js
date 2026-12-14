export const payoutIdempotencyKey = (payoutPublicId) => `po_${payoutPublicId}`;
export const payoutAttemptKey = (payoutPublicId, attemptNo) => attemptNo <= 1 ? payoutIdempotencyKey(payoutPublicId) : `${payoutIdempotencyKey(payoutPublicId)}_a${attemptNo}`;
export const refundIdempotencyKey = (transactionPublicId) => `rf_${transactionPublicId}`;
export const PAYOUT_MAX_ATTEMPTS = 5;
export const payoutBackoffMs = (attempt) => {
    const safe = Math.max(1, Math.min(attempt, 12));
    return Math.min(30_000 * 2 ** (safe - 1), 15 * 60_000);
};
export function checkPayoutLimits(input) {
    const { amountPaise, dayTotalPaise, maxPayoutPaise, dailyMaxPaise } = input;
    if (amountPaise <= 0n) {
        return { ok: false, code: 'AMOUNT_INVALID', reason: 'Payout amount must be greater than zero' };
    }
    if (amountPaise > maxPayoutPaise) {
        return {
            ok: false,
            code: 'PER_PAYOUT_LIMIT',
            reason: `Payout ${amountPaise} exceeds the per-payout limit ${maxPayoutPaise}`,
        };
    }
    if (dayTotalPaise + amountPaise > dailyMaxPaise) {
        return {
            ok: false,
            code: 'DAILY_LIMIT',
            reason: `Daily payout limit ${dailyMaxPaise} would be exceeded (${dayTotalPaise} already today)`,
        };
    }
    return { ok: true };
}
export function payoutGate(input) {
    if (!input.envEnabled)
        return 'PAUSED';
    if (input.paused)
        return 'PAUSED';
    if (!input.providerAvailable)
        return 'PROVIDER_OFF';
    return 'RUN';
}
export const isAmbiguousPayout = (status) => status === 'PROCESSING';
//# sourceMappingURL=payout-policy.js.map