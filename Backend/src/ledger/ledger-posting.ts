import type { LedgerLeg } from './ledger.service.js';

/**
 * Posting rules for every event SWON can currently account for.
 *
 * Keeping the legs here (rather than inline in the payment service) means the
 * live path, the historical backfill and the tests all use one definition.
 */

export const EVENT = {
  COLLECTION_CONFIRMED: 'COLLECTION_CONFIRMED',
  MANUAL_SETTLEMENT: 'MANUAL_SETTLEMENT',
  PAYOUT_PAID: 'PAYOUT_PAID',
  PAYOUT_REVERSED: 'PAYOUT_REVERSED',
  REFUND_SUCCEEDED: 'REFUND_SUCCEEDED',
  SETTLEMENT_FEES: 'SETTLEMENT_FEES_BOOKED',
} as const;

export type LedgerEventType = (typeof EVENT)[keyof typeof EVENT];

export const eventKeys = {
  collectionConfirmed: (txnPublicId: string) => `${EVENT.COLLECTION_CONFIRMED}:${txnPublicId}`,
  manualSettlement: (txnPublicId: string) => `${EVENT.MANUAL_SETTLEMENT}:${txnPublicId}`,
  payoutPaid: (payoutPublicId: string) => `${EVENT.PAYOUT_PAID}:${payoutPublicId}`,
  payoutReversed: (payoutPublicId: string) => `${EVENT.PAYOUT_REVERSED}:${payoutPublicId}`,
  refundSucceeded: (txnPublicId: string) => `${EVENT.REFUND_SUCCEEDED}:${txnPublicId}`,
  settlementFees: (batchPublicId: string) => `${EVENT.SETTLEMENT_FEES}:${batchPublicId}`,
};

const leg = (
  account: LedgerLeg['account'],
  direction: LedgerLeg['direction'],
  amountPaise: bigint,
): LedgerLeg => ({ account, direction, amountPaise });

/**
 * Employer money arrived through the gateway: cash sits in clearing, the worker
 * is owed the net, the platform earned the commission.
 */
export function collectionConfirmedLegs(input: { grossPaise: bigint; commissionPaise: bigint }): LedgerLeg[] {
  const net = input.grossPaise - input.commissionPaise;
  return [
    leg('PLATFORM_CLEARING', 'DEBIT', input.grossPaise),
    leg('WORKER_PAYABLE', 'CREDIT', net),
    leg('PLATFORM_REVENUE', 'CREDIT', input.commissionPaise),
  ];
}

/**
 * Employer paid the workers off-platform. No cash reached SWON, so the only
 * accounting fact is the commission the employer still owes the platform.
 */
export function manualSettlementLegs(input: { commissionPaise: bigint }): LedgerLeg[] {
  return [
    leg('EMPLOYER_RECEIVABLE', 'DEBIT', input.commissionPaise),
    leg('PLATFORM_REVENUE', 'CREDIT', input.commissionPaise),
  ];
}

/** The transfer left the platform: the payable is settled from clearing. */
export function payoutPaidLegs(input: { netPaise: bigint }): LedgerLeg[] {
  return [
    leg('WORKER_PAYABLE', 'DEBIT', input.netPaise),
    leg('PLATFORM_CLEARING', 'CREDIT', input.netPaise),
  ];
}

/** A returned transfer: cash comes back, the worker is owed again. */
export function payoutReversedLegs(input: { netPaise: bigint }): LedgerLeg[] {
  return [
    leg('PLATFORM_CLEARING', 'DEBIT', input.netPaise),
    leg('WORKER_PAYABLE', 'CREDIT', input.netPaise),
  ];
}

/**
 * Full refund of a collection that was never paid out — it unwinds exactly the
 * collection posting. (Refunds are refused once any payout is PAID, so there is
 * no worker-paid case to account for in Phase 2.)
 */
export function refundSucceededLegs(input: { grossPaise: bigint; commissionPaise: bigint }): LedgerLeg[] {
  return [
    leg('WORKER_PAYABLE', 'DEBIT', input.grossPaise - input.commissionPaise),
    leg('PLATFORM_REVENUE', 'DEBIT', input.commissionPaise),
    leg('PLATFORM_CLEARING', 'CREDIT', input.grossPaise),
  ];
}

/**
 * Provider fee + tax on that fee, booked from authoritative settlement data.
 * Never called with an unknown value: the caller only posts legs it actually has,
 * and a zero fee posts nothing.
 *
 * Note: this is bookkeeping only. It is not a GST/TDS compliance position.
 */
export function settlementFeeLegs(input: { feePaise: bigint; taxPaise: bigint }): LedgerLeg[] {
  const total = input.feePaise + input.taxPaise;
  return [
    leg('GATEWAY_FEES', 'DEBIT', input.feePaise),
    leg('TAX_PAYABLE', 'DEBIT', input.taxPaise),
    leg('PLATFORM_CLEARING', 'CREDIT', total),
  ];
}
