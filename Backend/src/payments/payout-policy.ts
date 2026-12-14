/**
 * Phase 1 financial-safety policy — pure, deterministic, integer-only.
 *
 * Everything here is a decision or an identifier, never a side effect, so the
 * P0 rules can be unit-tested without a database or a provider.
 */

// --------------------------------------------------------------- identifiers

/**
 * P0-1: one stable key per logical payout. Derived from the payout's own
 * public id, so a retry after a crash/timeout recomputes the SAME value — the
 * provider sees one transfer, not two.
 */
export const payoutIdempotencyKey = (payoutPublicId: string): string =>
  `po_${payoutPublicId}`;

/**
 * The key for one *submission* of a payout.
 *
 * Attempt 1 uses the payout's key. A retry after a definitive decline must use a
 * fresh key: a provider replays its cached answer for a key it has already
 * answered, so reusing it would make the retry a guaranteed no-op. Every key is
 * persisted on the payout row BEFORE the call, so a crash mid-attempt retries
 * with exactly the same key it used the first time.
 */
export const payoutAttemptKey = (payoutPublicId: string, attemptNo: number): string =>
  attemptNo <= 1 ? payoutIdempotencyKey(payoutPublicId) : `${payoutIdempotencyKey(payoutPublicId)}_a${attemptNo}`;

/**
 * P0-2: one stable key per refund. Phase 1 allows a single full refund per
 * transaction, so the transaction's public id is the logical identity.
 */
export const refundIdempotencyKey = (transactionPublicId: string): string =>
  `rf_${transactionPublicId}`;

// ------------------------------------------------------------ retry schedule

/** Bounded attempts before a job is parked as DEAD for an admin. */
export const PAYOUT_MAX_ATTEMPTS = 5;

/** 30s, 60s, 120s, 240s … capped at 15 minutes. attempt is 1-based. */
export const payoutBackoffMs = (attempt: number): number => {
  const safe = Math.max(1, Math.min(attempt, 12));
  return Math.min(30_000 * 2 ** (safe - 1), 15 * 60_000);
};

// ------------------------------------------------------------------- limits

export interface PayoutLimitInput {
  amountPaise: bigint;
  /** Already reserved/paid today (IST day), excluding this payout. */
  dayTotalPaise: bigint;
  maxPayoutPaise: bigint;
  dailyMaxPaise: bigint;
}

export type PayoutLimitVerdict =
  | { ok: true }
  | { ok: false; code: 'AMOUNT_INVALID' | 'PER_PAYOUT_LIMIT' | 'DAILY_LIMIT'; reason: string };

/**
 * P0-4: enforced on the backend at execution time. A zero or negative amount is
 * always refused; both caps are inclusive maxima.
 */
export function checkPayoutLimits(input: PayoutLimitInput): PayoutLimitVerdict {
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

// -------------------------------------------------------------- kill switch

export interface PayoutGateInput {
  /** PAYOUTS_ENABLED — default false, so a missing value means "no payouts". */
  envEnabled: boolean;
  /** Runtime admin pause (platform_config), stoppable at any moment. */
  paused: boolean;
  /** Adapter can move money at all (false for the production `disabled`). */
  providerAvailable: boolean;
}

export type PayoutGateDecision = 'RUN' | 'PAUSED' | 'PROVIDER_OFF';

/**
 * P0-4: distinguishes *stopping new payouts* from *a payout already submitted*.
 * A PAUSED/PROVIDER_OFF decision means "do not start a transfer"; it never
 * touches a payout that is already PROCESSING.
 */
export function payoutGate(input: PayoutGateInput): PayoutGateDecision {
  if (!input.envEnabled) return 'PAUSED';
  if (input.paused) return 'PAUSED';
  if (!input.providerAvailable) return 'PROVIDER_OFF';
  return 'RUN';
}

/** True when the provider result leaves the transfer in an unknown state. */
export const isAmbiguousPayout = (status: 'PAID' | 'FAILED' | 'PROCESSING'): boolean =>
  status === 'PROCESSING';
