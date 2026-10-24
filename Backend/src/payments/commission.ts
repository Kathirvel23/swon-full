import { ApiError } from '../common/api-error.js';

/**
 * Phase 1 commission engine — pure, deterministic, integer-only.
 *
 * Model (approved): the employer pays the agreed gross wage; the platform
 * commission is DEDUCTED from the worker's wage, so:
 *
 *      gross = agreed wage
 *      commission = round-half-up(gross × rateBp / 10 000)
 *      net = gross − commission
 *
 * Basis points (1 bp = 0.01%) avoid floating point entirely. Rates are
 * snapshotted onto the Earning at finalization and never recomputed from
 * current configuration.
 */

export const COMMISSION_POLICY_KEY = 'PAYMENT_COMMISSION_POLICY';
export const BASIS_POINTS = 10_000n;
export const MAX_RATE_BP = 10_000; // 100.00%

export interface CommissionPolicy {
  rateBp: number;
  effectiveFrom: string; // ISO-8601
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

/**
 * Validate a policy payload from admin config. Rejects anything that is not
 * an exact, safe shape — an unparseable policy must never silently price work.
 */
export function parseCommissionPolicy(raw: unknown): CommissionPolicy {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ApiError('VALIDATION_FAILED', 'Commission policy must be an object');
  }
  const obj = raw as Record<string, unknown>;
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

/**
 * Resolve the policy at pricing time. Phase 1 stores only the current policy
 * (history lives in the append-only audit log) and requires writes to be
 * effective immediately, so there is no look-back ambiguity.
 */
export function resolveCommissionPolicy(raw: unknown, version: number, at: Date = new Date()): ResolvedCommissionPolicy {
  if (raw === undefined || raw === null) {
    throw new ApiError('SERVICE_UNAVAILABLE', 'Commission policy is not configured');
  }
  const policy = parseCommissionPolicy(raw);
  const effectiveFrom = new Date(policy.effectiveFrom);
  // Allow a small clock-skew window. A future-dated policy cannot be resolved
  // against the current value alone (no history table), so it is refused.
  if (effectiveFrom.getTime() > at.getTime() + 5 * 60_000) {
    throw new ApiError('VALIDATION_FAILED', 'Commission policy effectiveFrom is in the future');
  }
  return { rateBp: policy.rateBp, effectiveFrom, policyVersion: version };
}

/**
 * Split one worker's gross wage. Half-up rounding on positive integers:
 *   commission = floor((gross × rateBp + 5000) / 10000)
 * This is the exact integer half-up of gross × rateBp / 10000.
 */
export function splitGross(grossPaise: bigint, rateBp: number): Allocation {
  if (grossPaise < 0n) throw new ApiError('VALIDATION_FAILED', 'Gross payable cannot be negative');
  if (!Number.isInteger(rateBp) || rateBp < 0 || rateBp > MAX_RATE_BP) {
    throw new ApiError('VALIDATION_FAILED', 'Commission rate out of range');
  }
  if (grossPaise === 0n || rateBp === 0) {
    return { grossPaise, commissionPaise: 0n, netPaise: grossPaise };
  }
  const commissionPaise = (grossPaise * BigInt(rateBp) + BASIS_POINTS / 2n) / BASIS_POINTS;
  return { grossPaise, commissionPaise, netPaise: grossPaise - commissionPaise };
}

/**
 * Totals must reconcile exactly: Σnet + Σcommission = Σgross, and the
 * collection total must equal the gross. Integer paise only.
 */
export function assertAllocationInvariant(
  allocations: readonly Allocation[],
  expectedGrossPaise?: bigint,
): { grossPaise: bigint; commissionPaise: bigint; netPaise: bigint } {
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

/** Format basis points for display/admin input (500 → "5.00"). */
export function formatRateBp(rateBp: number): string {
  return (rateBp / 100).toFixed(2);
}
