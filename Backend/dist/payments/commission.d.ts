export declare const COMMISSION_POLICY_KEY = "PAYMENT_COMMISSION_POLICY";
export declare const BASIS_POINTS = 10000n;
export declare const MAX_RATE_BP = 10000;
export interface CommissionPolicy {
    rateBp: number;
    effectiveFrom: string;
}
export interface ResolvedCommissionPolicy {
    rateBp: number;
    effectiveFrom: Date;
    policyVersion: number;
}
export interface Allocation {
    grossPaise: bigint;
    commissionPaise: bigint;
    netPaise: bigint;
}
export declare function parseCommissionPolicy(raw: unknown): CommissionPolicy;
export declare function resolveCommissionPolicy(raw: unknown, version: number, at?: Date): ResolvedCommissionPolicy;
export declare function splitGross(grossPaise: bigint, rateBp: number): Allocation;
export declare function assertAllocationInvariant(allocations: readonly Allocation[], expectedGrossPaise?: bigint): {
    grossPaise: bigint;
    commissionPaise: bigint;
    netPaise: bigint;
};
export declare function formatRateBp(rateBp: number): string;
