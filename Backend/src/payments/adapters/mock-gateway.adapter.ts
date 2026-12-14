import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

import { ApiError } from '../../common/api-error.js';
import type {
  CollectionSimulation,
  CreateCollectionInput,
  CreateCollectionResult,
  CreatePayoutInput,
  PaymentEvent,
  PaymentEventType,
  PaymentGatewayPort,
  PayoutResult,
  RefundInput,
  RefundResult,
} from '../payment-gateway.port.js';

/**
 * Phase 1 mock adapter — NO network, NO money.
 *
 * Deterministic by design: callers pass a simulation hint (test/dev only) and
 * the adapter returns the matching result. Every collection state change is
 * still delivered as a signed webhook event and applied through the SAME
 * verification path a real provider will use.
 */
export class MockPaymentGateway implements PaymentGatewayPort {
  readonly name = 'mock';
  readonly available = true;

  /**
   * P0-1 simulation of provider-side idempotency: a key that already produced a
   * definitive outcome returns that same outcome instead of a second transfer.
   * A TIMEOUT is deliberately NOT recorded — that is the ambiguous case a real
   * provider leaves you in, and the queue must handle it without a retry.
   */
  private readonly settled = new Map<string, PayoutResult>();
  private readonly refunds = new Map<string, RefundResult>();

  constructor(
    private readonly webhookSecret: string,
    private readonly checkoutBaseUrl: string,
  ) {}

  async createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult> {
    const providerOrderId = `mock_order_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    return {
      provider: this.name,
      providerOrderId,
      checkoutUrl: `${this.checkoutBaseUrl}/mock-checkout/${input.orderPublicId}`,
    };
  }

  signBody(body: unknown): string {
    // The controller now hands over the raw webhook text (signature covers the
    // bytes on the wire); sign that verbatim so mock and real adapters agree.
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    return createHmac('sha256', this.webhookSecret).update(raw).digest('hex');
  }

  verifyWebhook(
    headers: Record<string, string | string[] | undefined>,
    body: unknown,
  ): PaymentEvent {
    const header = headers['x-payment-signature'] ?? headers['X-Payment-Signature'];
    const signature = Array.isArray(header) ? header[0] : header;
    if (!signature || typeof signature !== 'string') {
      throw new ApiError('UNAUTHENTICATED', 'Missing webhook signature');
    }
    const expected = Buffer.from(this.signBody(body), 'hex');
    const received = Buffer.from(signature.trim(), 'hex');
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      throw new ApiError('UNAUTHENTICATED', 'Invalid webhook signature');
    }
    return this.parseEvent(body);
  }

  private parseEvent(body: unknown): PaymentEvent {
    const parsed = typeof body === 'string' ? (JSON.parse(body) as unknown) : body;
    if (typeof parsed !== 'object' || parsed === null) {
      throw new ApiError('VALIDATION_FAILED', 'Webhook body must be an object');
    }
    const b = parsed as Record<string, unknown>;
    const types: PaymentEventType[] = [
      'PAYMENT_PAID',
      'PAYMENT_FAILED',
      'PAYMENT_PENDING',
      'PAYMENT_CANCELLED',
      'PAYMENT_EXPIRED',
      'REFUND_SUCCEEDED',
      'REFUND_FAILED',
    ];
    if (typeof b.eventId !== 'string' || b.eventId.length < 8) {
      throw new ApiError('VALIDATION_FAILED', 'Webhook eventId is required');
    }
    if (typeof b.type !== 'string' || !types.includes(b.type as PaymentEventType)) {
      throw new ApiError('VALIDATION_FAILED', 'Unknown webhook event type');
    }
    if (typeof b.providerOrderId !== 'string' || b.providerOrderId.length === 0) {
      throw new ApiError('VALIDATION_FAILED', 'Webhook providerOrderId is required');
    }
    if (typeof b.amountPaise !== 'string' || !/^\d+$/.test(b.amountPaise)) {
      throw new ApiError('VALIDATION_FAILED', 'Webhook amountPaise must be a decimal string');
    }
    if (b.currency !== 'INR') {
      throw new ApiError('VALIDATION_FAILED', 'Unsupported currency');
    }
    if (typeof b.occurredAt !== 'string' || Number.isNaN(Date.parse(b.occurredAt))) {
      throw new ApiError('VALIDATION_FAILED', 'Webhook occurredAt must be ISO-8601');
    }
    return {
      provider: this.name,
      eventId: b.eventId,
      type: b.type as PaymentEventType,
      providerOrderId: b.providerOrderId,
      ...(typeof b.providerPaymentId === 'string' ? { providerPaymentId: b.providerPaymentId } : {}),
      amountPaise: b.amountPaise,
      currency: 'INR',
      occurredAt: b.occurredAt,
      ...(typeof b.reason === 'string' ? { reason: b.reason } : {}),
    };
  }

  async createPayout(input: CreatePayoutInput): Promise<PayoutResult> {
    const replay = this.settled.get(input.idempotencyKey);
    if (replay) return replay; // same key ⇒ same transfer, never a second one

    const outcome = input.simulation ?? 'SUCCESS';
    if (outcome === 'FAILURE') {
      const failed: PayoutResult = {
        status: 'FAILED',
        errorCode: 'MOCK_PAYOUT_FAILED',
        reason: 'Simulated payout failure',
      };
      this.settled.set(input.idempotencyKey, failed);
      return failed;
    }
    if (outcome === 'TIMEOUT') {
      // Ambiguous: money may or may not have moved. Never cached.
      return { status: 'PROCESSING', errorCode: 'MOCK_PAYOUT_TIMEOUT', reason: 'Simulated provider timeout' };
    }
    if (outcome === 'PENDING') {
      return { status: 'PROCESSING', errorCode: 'MOCK_PAYOUT_PENDING', reason: 'Simulated pending payout' };
    }
    const paid: PayoutResult = {
      status: 'PAID',
      providerTransferId: `mock_tr_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    };
    this.settled.set(input.idempotencyKey, paid);
    return paid;
  }

  /** P0-1: an ambiguous outcome can be reconciled before any retry. */
  async lookupPayout(input: { idempotencyKey: string }): Promise<PayoutResult | null> {
    return this.settled.get(input.idempotencyKey) ?? null;
  }

  /** P0-2: resolve an ambiguous refund before any retry is allowed. */
  async lookupRefund(input: { idempotencyKey: string }): Promise<RefundResult | null> {
    return this.refunds.get(input.idempotencyKey) ?? null;
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    // P0-2: same idempotency key ⇒ the same refund, never a second one.
    const replay = this.refunds.get(input.idempotencyKey);
    if (replay) return replay;
    const result: RefundResult = {
      status: 'SUCCEEDED',
      providerRefundId: `mock_rf_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    };
    this.refunds.set(input.idempotencyKey, result);
    return result;
  }

  buildSimulatedEvent(
    order: { providerOrderId: string; currency: 'INR' },
    outcome: CollectionSimulation,
  ): { event: PaymentEvent; signature: string } {
    const map: Record<CollectionSimulation, PaymentEventType> = {
      SUCCESS: 'PAYMENT_PAID',
      FAILURE: 'PAYMENT_FAILED',
      PENDING: 'PAYMENT_PENDING',
      TIMEOUT: 'PAYMENT_PENDING',
      CANCELLED: 'PAYMENT_CANCELLED',
    };
    const type = map[outcome];
    const event: PaymentEvent = {
      provider: this.name,
      eventId: `mock_evt_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
      type,
      providerOrderId: order.providerOrderId,
      ...(type === 'PAYMENT_PAID'
        ? { providerPaymentId: `mock_pay_${randomUUID().replace(/-/g, '').slice(0, 20)}` }
        : {}),
      amountPaise: '0', // filled by the caller with the order amount before signing
      currency: order.currency,
      occurredAt: new Date().toISOString(),
      ...(type === 'PAYMENT_FAILED' ? { reason: 'Simulated collection failure' } : {}),
    };
    return { event, signature: this.signBody(event) };
  }
}
