import { ApiError } from '../common/api-error.js';
const ACTION_RULES = {
    eligible: ['PENDING'],
    approve: ['ELIGIBLE'],
    pay: ['APPROVED', 'PROCESSING'],
    adjust: ['PENDING', 'ELIGIBLE', 'APPROVED', 'PROCESSING'],
    cancel: ['PENDING'],
    hold: ['ELIGIBLE', 'APPROVED'],
    release: ['ON_HOLD'],
};
export function assertEarningAction(action, status) {
    const allowed = ACTION_RULES[action];
    if (!allowed)
        throw new ApiError('VALIDATION_FAILED', `Unknown earning action: ${action}`);
    if (!allowed.includes(status)) {
        throw new ApiError('EARNING_STATE_INVALID', `Earning in ${status} cannot ${action}`);
    }
}
export function computeEarningAmount(payType, ratePaise, approved) {
    if (approved.approvedDays === 0 && approved.approvedMinutes === 0)
        return 0n;
    switch (payType) {
        case 'DAY':
            return ratePaise * BigInt(approved.approvedDays);
        case 'HOUR':
            return (ratePaise * BigInt(approved.approvedMinutes)) / 60n;
        case 'TOTAL':
            return ratePaise;
        default:
            return 0n;
    }
}
export function amountAfterAdjust(amountPaise, deltaPaise) {
    return amountPaise + deltaPaise;
}
export function assertAdjust(status) {
    if (!ACTION_RULES.adjust.includes(status)) {
        throw new ApiError('EARNING_STATE_INVALID', `A ${status} earning cannot be adjusted`);
    }
}
export function reconciles(lockedAmounts, totalPaise, requestCurrency, lockedCurrency) {
    if (lockedAmounts.length === 0)
        return false;
    if (requestCurrency !== lockedCurrency)
        return false;
    const sum = lockedAmounts.reduce((acc, n) => acc + n, 0n);
    return sum === totalPaise;
}
export function isCollectionTerminal(status) {
    return ['PAID', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED'].includes(status);
}
const COLLECTION_RULES = {
    CREATED: ['PENDING', 'PROCESSING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
    PENDING: ['PROCESSING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
    PROCESSING: ['PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
    PAID: ['REFUNDED'],
};
export function assertCollectionTransition(from, to) {
    if (from === to)
        return;
    const allowed = COLLECTION_RULES[from] ?? [];
    if (!allowed.includes(to)) {
        throw new ApiError('STATE_INVALID', `Collection in ${from} cannot move to ${to}`);
    }
}
const PAYOUT_RULES = {
    PENDING: ['PROCESSING', 'FAILED', 'PAID', 'REVERSED'],
    PROCESSING: ['PAID', 'FAILED', 'REVERSED'],
    FAILED: ['PROCESSING', 'REVERSED'],
    PAID: [],
    REVERSED: [],
};
export function assertPayoutTransition(from, to) {
    if (from === to)
        return;
    const allowed = PAYOUT_RULES[from] ?? [];
    if (!allowed.includes(to)) {
        throw new ApiError('STATE_INVALID', `Payout in ${from} cannot move to ${to}`);
    }
}
export function assertRefundEligible(collectionStatus, payoutStatuses) {
    if (collectionStatus !== 'PAID') {
        throw new ApiError('STATE_INVALID', 'Only a confirmed collection can be refunded');
    }
    if (payoutStatuses.some((s) => s === 'PAID')) {
        throw new ApiError('STATE_INVALID', 'Cannot refund — a worker payout has already been paid');
    }
}
export function assertRefundReversal(status) {
    if (status !== 'PROCESSING' && status !== 'APPROVED') {
        throw new ApiError('EARNING_STATE_INVALID', `Earning in ${status} cannot be returned to APPROVED`);
    }
}
export function assertCollectable(status) {
    if (status === 'ON_HOLD') {
        throw new ApiError('EARNING_STATE_INVALID', 'An earning on hold cannot be collected');
    }
    if (status !== 'APPROVED') {
        throw new ApiError('EARNING_STATE_INVALID', `Earning in ${status} is not approved for collection`);
    }
}
//# sourceMappingURL=payments.domain.js.map