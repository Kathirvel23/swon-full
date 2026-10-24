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
    return createHmac('sha256', this.webhookSecret).update(JSON.stringify(body)).digest('hex');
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
    if (typeof body !== 'object' || body === null) {
      throw new ApiError('VALIDATION_FAILED', 'Webhook body must be an object');
    }
    const b = body as Record<string, unknown>;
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
    const outcome = input.simulation ?? 'SUCCESS';
    if (outcome === 'FAILURE') {
      return { status: 'FAILED', errorCode: 'MOCK_PAYOUT_FAILED', reason: 'Simulated payout failure' };
    }
    if (outcome === 'TIMEOUT') {
      return { status: 'PROCESSING', errorCode: 'MOCK_PAYOUT_TIMEOUT', reason: 'Simulated provider timeout' };
    }
    if (outcome === 'PENDING') {
      return { status: 'PROCESSING', errorCode: 'MOCK_PAYOUT_PENDING', reason: 'Simulated pending payout' };
    }
    return {
      status: 'PAID',
      providerTransferId: `mock_tr_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    void input;
    return {
      status: 'SUCCEEDED',
      providerRefundId: `mock_rf_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    };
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
