import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { ApiError } from '../../common/api-error.js';
export class MockPaymentGateway {
    webhookSecret;
    checkoutBaseUrl;
    name = 'mock';
    available = true;
    settled = new Map();
    refunds = new Map();
    constructor(webhookSecret, checkoutBaseUrl) {
        this.webhookSecret = webhookSecret;
        this.checkoutBaseUrl = checkoutBaseUrl;
    }
    async createCollection(input) {
        const providerOrderId = `mock_order_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
        return {
            provider: this.name,
            providerOrderId,
            checkoutUrl: `${this.checkoutBaseUrl}/mock-checkout/${input.orderPublicId}`,
        };
    }
    signBody(body) {
        const raw = typeof body === 'string' ? body : JSON.stringify(body);
        return createHmac('sha256', this.webhookSecret).update(raw).digest('hex');
    }
    verifyWebhook(headers, body) {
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
    parseEvent(body) {
        const parsed = typeof body === 'string' ? JSON.parse(body) : body;
        if (typeof parsed !== 'object' || parsed === null) {
            throw new ApiError('VALIDATION_FAILED', 'Webhook body must be an object');
        }
        const b = parsed;
        const types = [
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
        if (typeof b.type !== 'string' || !types.includes(b.type)) {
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
            type: b.type,
            providerOrderId: b.providerOrderId,
            ...(typeof b.providerPaymentId === 'string' ? { providerPaymentId: b.providerPaymentId } : {}),
            amountPaise: b.amountPaise,
            currency: 'INR',
            occurredAt: b.occurredAt,
            ...(typeof b.reason === 'string' ? { reason: b.reason } : {}),
        };
    }
    async createPayout(input) {
        const replay = this.settled.get(input.idempotencyKey);
        if (replay)
            return replay;
        const outcome = input.simulation ?? 'SUCCESS';
        if (outcome === 'FAILURE') {
            const failed = {
                status: 'FAILED',
                errorCode: 'MOCK_PAYOUT_FAILED',
                reason: 'Simulated payout failure',
            };
            this.settled.set(input.idempotencyKey, failed);
            return failed;
        }
        if (outcome === 'TIMEOUT') {
            return { status: 'PROCESSING', errorCode: 'MOCK_PAYOUT_TIMEOUT', reason: 'Simulated provider timeout' };
        }
        if (outcome === 'PENDING') {
            return { status: 'PROCESSING', errorCode: 'MOCK_PAYOUT_PENDING', reason: 'Simulated pending payout' };
        }
        const paid = {
            status: 'PAID',
            providerTransferId: `mock_tr_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
        };
        this.settled.set(input.idempotencyKey, paid);
        return paid;
    }
    async lookupPayout(input) {
        return this.settled.get(input.idempotencyKey) ?? null;
    }
    async lookupRefund(input) {
        return this.refunds.get(input.idempotencyKey) ?? null;
    }
    async refund(input) {
        const replay = this.refunds.get(input.idempotencyKey);
        if (replay)
            return replay;
        const result = {
            status: 'SUCCEEDED',
            providerRefundId: `mock_rf_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
        };
        this.refunds.set(input.idempotencyKey, result);
        return result;
    }
    buildSimulatedEvent(order, outcome) {
        const map = {
            SUCCESS: 'PAYMENT_PAID',
            FAILURE: 'PAYMENT_FAILED',
            PENDING: 'PAYMENT_PENDING',
            TIMEOUT: 'PAYMENT_PENDING',
            CANCELLED: 'PAYMENT_CANCELLED',
        };
        const type = map[outcome];
        const event = {
            provider: this.name,
            eventId: `mock_evt_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
            type,
            providerOrderId: order.providerOrderId,
            ...(type === 'PAYMENT_PAID'
                ? { providerPaymentId: `mock_pay_${randomUUID().replace(/-/g, '').slice(0, 20)}` }
                : {}),
            amountPaise: '0',
            currency: order.currency,
            occurredAt: new Date().toISOString(),
            ...(type === 'PAYMENT_FAILED' ? { reason: 'Simulated collection failure' } : {}),
        };
        return { event, signature: this.signBody(event) };
    }
}
//# sourceMappingURL=mock-gateway.adapter.js.map