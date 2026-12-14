/**
 * Provider-neutral payment boundary (Phase 1).
 *
 * The payment engine depends ONLY on this port. Phase 2 swaps the mock
 * adapter for an approved Razorpay adapter without touching commission,
 * allocation, collection, or payout rules.
 *
 * Security: the client never proves success. Every collection/payout state
 * change originates from the adapter (Phase 2: signed webhook / provider API).
 */

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export type CollectionSimulation = 'SUCCESS' | 'FAILURE' | 'PENDING' | 'TIMEOUT' | 'CANCELLED';
export type PayoutSimulation = 'SUCCESS' | 'FAILURE' | 'TIMEOUT' | 'PENDING';

/** Mock-only hints. Ignored by real adapters and rejected in production. */
export interface SimulationHint {
  collection?: CollectionSimulation;
  payout?: PayoutSimulation;
}

export interface CreateCollectionInput {
  orderPublicId: string;
  amountPaise: bigint;
  currency: 'INR';
  description: string;
  /** Stable provider-side dedupe key — the same value is reused on retry. */
  idempotencyKey: string;
  simulation?: SimulationHint;
}

export interface CreateCollectionResult {
  provider: string;
  providerOrderId: string;
  checkoutUrl: string;
}

export type PaymentEventType =
  | 'PAYMENT_PAID'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_CANCELLED'
  | 'PAYMENT_EXPIRED'
  | 'REFUND_SUCCEEDED'
  | 'REFUND_FAILED';

export interface PaymentEvent {
  provider: string;
  eventId: string;
  type: PaymentEventType;
  providerOrderId: string;
  providerPaymentId?: string;
  amountPaise: string; // JSON-safe decimal string
  currency: 'INR';
  occurredAt: string; // ISO-8601
  reason?: string;
}

export interface CreatePayoutInput {
  payoutPublicId: string;
  amountPaise: bigint;
  currency: 'INR';
  recipientRef: string;
  description: string;
  /**
   * P0-1: stable provider-side idempotency key (`po_<payoutPublicId>`).
   * Persisted before the call and reused on every retry — a timeout must never
   * become a second transfer.
   */
  idempotencyKey: string;
  simulation?: PayoutSimulation;
}

export interface PayoutResult {
  status: 'PAID' | 'FAILED' | 'PROCESSING';
  providerTransferId?: string;
  errorCode?: string;
  reason?: string;
}

export interface RefundInput {
  orderPublicId: string;
  providerPaymentId: string;
  amountPaise: bigint;
  currency: 'INR';
  reason: string;
  /** P0-2: stable provider-side idempotency key (`rf_<transactionPublicId>`). */
  idempotencyKey: string;
}

export interface RefundResult {
  status: 'SUCCEEDED' | 'FAILED';
  providerRefundId?: string;
  reason?: string;
}

export interface PaymentGatewayPort {
  readonly name: string;
  /**
   * False when this adapter cannot move money at all (the production
   * `disabled` placeholder). The payout queue uses this to park work instead of
   * burning retry attempts against a provider that is switched off.
   */
  readonly available: boolean;
  /** Create a provider order for an employer collection. */
  createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult>;
  /** Verify + parse a provider callback. MUST throw on an invalid signature. */
  verifyWebhook(headers: Record<string, string | string[] | undefined>, body: unknown): PaymentEvent;
  /** Initiate (or retry) a worker payout. */
  createPayout(input: CreatePayoutInput): Promise<PayoutResult>;
  /**
   * P0-1 (optional capability): ask the provider what happened to a payout we
   * submitted under `idempotencyKey`. Returns null when the provider has no
   * record — which lets a safe retry proceed. Adapters that cannot answer this
   * must leave it undefined; the queue then refuses to auto-retry an ambiguous
   * outcome and hands it to an admin instead.
   */
  lookupPayout?(input: { idempotencyKey: string; payoutPublicId: string }): Promise<PayoutResult | null>;
  /**
   * P0-2 (optional capability): ask the provider what happened to a refund whose
   * answer was lost. Returns null when the provider has no record. Adapters that
   * cannot answer leave this undefined; the admin then resolves it manually.
   */
  lookupRefund?(input: { idempotencyKey: string; orderPublicId: string }): Promise<RefundResult | null>;
  /** Full refund of a confirmed collection. */
  refund(input: RefundInput): Promise<RefundResult>;
  /** Mock/test helper: produce a signed event for the trusted apply path. */
  buildSimulatedEvent(
    order: { providerOrderId: string; currency: 'INR' },
    outcome: CollectionSimulation,
  ): { event: PaymentEvent; signature: string };
}
