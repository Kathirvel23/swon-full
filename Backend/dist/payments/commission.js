import { ApiError } from '../common/api-error.js';
export const COMMISSION_POLICY_KEY = 'PAYMENT_COMMISSION_POLICY';
export const BASIS_POINTS = 10000n;
export const MAX_RATE_BP = 10_000;
export function parseCommissionPolicy(raw) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
        throw new ApiError('VALIDATION_FAILED', 'Commission policy must be an object');
    }
    const obj = raw;
    const rateBp = obj.rateBp;
    if (typeof rateBp !== 'number' || !Number.isInteger(rateBp) || rateBp < 0 || rateBp > MAX_RATE_BP) {
        throw new ApiError('VALIDATION_FAILED', 'rateBp must be an integer between 0 and 10000');
    }
    const effectiveFrom = obj.effectiveFrom;
    if (typeof effectiveFrom !== 'string' || Number.isNaN(Date.parse(effectiveFrom))) {
        throw new ApiError('VALIDATION_FAILED', 'effectiveFrom must be an ISO-8601 timestamp');
    }
    return { rateBp, effectiveFrom: new Date(effectiveFrom).toISOString() };
}
export function resolveCommissionPolicy(raw, version, at = new Date()) {
    if (raw === undefined || raw === null) {
        throw new ApiError('SERVICE_UNAVAILABLE', 'Commission policy is not configured');
    }
    const policy = parseCommissionPolicy(raw);
    const effectiveFrom = new Date(policy.effectiveFrom);
    if (effectiveFrom.getTime() > at.getTime() + 5 * 60_000) {
        throw new ApiError('VALIDATION_FAILED', 'Commission policy effectiveFrom is in the future');
    }
    return { rateBp: policy.rateBp, effectiveFrom, policyVersion: version };
}
export function splitGross(grossPaise, rateBp) {
    if (grossPaise < 0n)
        throw new ApiError('VALIDATION_FAILED', 'Gross payable cannot be negative');
    if (!Number.isInteger(rateBp) || rateBp < 0 || rateBp > MAX_RATE_BP) {
        throw new ApiError('VALIDATION_FAILED', 'Commission rate out of range');
    }
    if (grossPaise === 0n || rateBp === 0) {
        return { grossPaise, commissionPaise: 0n, netPaise: grossPaise };
    }
    const commissionPaise = (grossPaise * BigInt(rateBp) + BASIS_POINTS / 2n) / BASIS_POINTS;
    return { grossPaise, commissionPaise, netPaise: grossPaise - commissionPaise };
}
export function assertAllocationInvariant(allocations, expectedGrossPaise) {
    let gross = 0n;
    let commission = 0n;
    let net = 0n;
    for (const a of allocations) {
        if (a.netPaise + a.commissionPaise !== a.grossPaise) {
            throw new ApiError('VALIDATION_FAILED', 'Allocation does not reconcile (net + commission ≠ gross)');
        }
        gross += a.grossPaise;
        commission += a.commissionPaise;
        net += a.netPaise;
    }
    if (net + commission !== gross) {
        throw new ApiError('VALIDATION_FAILED', 'Allocation totals do not reconcile');
    }
    if (expectedGrossPaise !== undefined && gross !== expectedGrossPaise) {
        throw new ApiError('AMOUNT_MISMATCH', 'Allocation total does not match the collection amount');
    }
    return { grossPaise: gross, commissionPaise: commission, netPaise: net };
}
export function formatRateBp(rateBp) {
    return (rateBp / 100).toFixed(2);
}
//# sourceMappingURL=commission.js.map