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
}

export interface RefundResult {
  status: 'SUCCEEDED' | 'FAILED';
  providerRefundId?: string;
  reason?: string;
}

export interface PaymentGatewayPort {
  readonly name: string;
  /** Create a provider order for an employer collection. */
  createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult>;
  /** Verify + parse a provider callback. MUST throw on an invalid signature. */
  verifyWebhook(headers: Record<string, string | string[] | undefined>, body: unknown): PaymentEvent;
  /** Initiate (or retry) a worker payout. */
  createPayout(input: CreatePayoutInput): Promise<PayoutResult>;
  /** Full refund of a confirmed collection. */
  refund(input: RefundInput): Promise<RefundResult>;
  /** Mock/test helper: produce a signed event for the trusted apply path. */
  buildSimulatedEvent(
    order: { providerOrderId: string; currency: 'INR' },
    outcome: CollectionSimulation,
  ): { event: PaymentEvent; signature: string };
}
