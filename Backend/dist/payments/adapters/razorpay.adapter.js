import { createHmac, timingSafeEqual } from 'node:crypto';
import { ApiError } from '../../common/api-error.js';
const DEFAULT_BASE_URL = 'https://api.razorpay.com/v1';
const REQUEST_TIMEOUT_MS = 10_000;
function at(value, ...path) {
    let cur = value;
    for (const key of path) {
        if (typeof cur !== 'object' || cur === null)
            return undefined;
        cur = cur[key];
    }
    return cur;
}
function asString(value) {
    return typeof value === 'string' && value.length > 0 ? value : undefined;
}
function asNumber(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}
export class RazorpayPaymentGateway {
    config;
    name = 'razorpay';
    available = true;
    baseUrl;
    fetchImpl;
    callbackUrl;
    constructor(config) {
        this.config = config;
        if (!config.keyId || !config.keySecret) {
            throw new Error('Razorpay keys are missing — refusing to start with a half-configured gateway');
        }
        if (!config.webhookSecret || config.webhookSecret.length < 16) {
            throw new Error('RAZORPAY_WEBHOOK_SECRET must be at least 16 chars');
        }
        this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
        this.fetchImpl = config.fetchImpl ?? fetch;
        this.callbackUrl = config.callbackUrl;
    }
    async createCollection(input) {
        const body = {
            amount: Number(input.amountPaise),
            currency: input.currency,
            description: input.description.slice(0, 2048),
            reference_id: input.orderPublicId.slice(0, 40),
            notes: { orderPublicId: input.orderPublicId },
        };
        if (this.callbackUrl) {
            body.callback_url = this.callbackUrl;
            body.callback_method = 'get';
        }
        const link = await this.request('POST', '/payment_links', body);
        const id = asString(link.id);
        const shortUrl = asString(link.short_url);
        if (!id || !shortUrl) {
            throw new ApiError('SERVICE_UNAVAILABLE', 'Razorpay did not return a payment link');
        }
        return { provider: this.name, providerOrderId: id, checkoutUrl: shortUrl };
    }
    verifyWebhook(headers, body) {
        const signature = asString(Array.isArray(headers['x-razorpay-signature'])
            ? headers['x-razorpay-signature'][0]
            : headers['x-razorpay-signature']);
        if (!signature)
            throw new ApiError('UNAUTHENTICATED', 'Missing webhook signature');
        const raw = typeof body === 'string' ? body : JSON.stringify(body);
        const expected = createHmac('sha256', this.config.webhookSecret).update(raw).digest();
        let received;
        try {
            received = Buffer.from(signature.trim(), 'hex');
        }
        catch {
            throw new ApiError('UNAUTHENTICATED', 'Invalid webhook signature');
        }
        if (received.length !== expected.length || !timingSafeEqual(expected, received)) {
            throw new ApiError('UNAUTHENTICATED', 'Invalid webhook signature');
        }
        let parsed;
        try {
            parsed = JSON.parse(raw);
        }
        catch {
            throw new ApiError('VALIDATION_FAILED', 'Webhook body must be JSON');
        }
        return this.parseEvent(headers, parsed);
    }
    parseEvent(headers, body) {
        const eventType = asString(body.event) ?? '';
        const eventId = asString(Array.isArray(headers['x-razorpay-event-id'])
            ? headers['x-razorpay-event-id'][0]
            : headers['x-razorpay-event-id']) ?? asString(body.event_id) ?? `${eventType}:${asString(body.created_at) ?? 'unknown'}`;
        const occurredAt = asNumber(body.created_at)
            ? new Date(Number(body.created_at) * 1000).toISOString()
            : new Date().toISOString();
        const map = {
            'payment_link.paid': 'PAYMENT_PAID',
            'payment.captured': 'PAYMENT_PAID',
            'order.paid': 'PAYMENT_PAID',
            'payment.failed': 'PAYMENT_FAILED',
            'payment_link.cancelled': 'PAYMENT_CANCELLED',
            'payment_link.expired': 'PAYMENT_EXPIRED',
            'refund.processed': 'REFUND_SUCCEEDED',
            'refund.failed': 'REFUND_FAILED',
        };
        const type = map[eventType];
        if (!type) {
            return {
                provider: this.name,
                eventId,
                type: 'PAYMENT_PENDING',
                providerOrderId: `unhandled:${eventType || 'unknown'}`,
                amountPaise: '0',
                currency: 'INR',
                occurredAt,
                reason: `Unhandled event ${eventType}`,
            };
        }
        const link = at(body, 'payload', 'payment_link', 'entity');
        const payment = at(body, 'payload', 'payment', 'entity');
        const order = at(body, 'payload', 'order', 'entity');
        const refund = at(body, 'payload', 'refund', 'entity');
        const providerOrderId = asString(at(link, 'id')) ?? asString(at(order, 'id')) ?? asString(at(payment, 'order_id'));
        const amountPaise = asNumber(at(link, 'amount')) ??
            asNumber(at(payment, 'amount')) ??
            asNumber(at(order, 'amount')) ??
            asNumber(at(refund, 'amount'));
        if (!providerOrderId) {
            throw new ApiError('VALIDATION_FAILED', `Webhook ${eventType} has no provider order id`);
        }
        if (amountPaise === undefined) {
            throw new ApiError('VALIDATION_FAILED', `Webhook ${eventType} has no amount`);
        }
        return {
            provider: this.name,
            eventId,
            type,
            providerOrderId,
            providerPaymentId: asString(at(payment, 'id')) ?? asString(at(refund, 'payment_id')),
            amountPaise: String(amountPaise),
            currency: 'INR',
            occurredAt,
            reason: asString(at(payment, 'error_description')) ??
                asString(at(refund, 'status')) ??
                undefined,
        };
    }
    async createPayout(input) {
        if (!this.config.accountNumber) {
            throw new ApiError('SERVICE_UNAVAILABLE', 'RazorpayX account number is not configured');
        }
        if (!input.recipientRef) {
            throw new ApiError('VALIDATION_FAILED', 'Worker has no payout beneficiary on file');
        }
        const body = {
            account_number: this.config.accountNumber,
            fund_account_id: input.recipientRef,
            amount: Number(input.amountPaise),
            currency: input.currency,
            mode: 'IMPS',
            purpose: 'payout',
            queue_if_low_balance: false,
            reference_id: input.payoutPublicId,
            narration: 'SWON payout',
            notes: { payoutPublicId: input.payoutPublicId },
        };
        const res = await this.request('POST', '/payouts', body, {
            'X-Payout-Idempotency': input.idempotencyKey,
        });
        return this.toPayoutResult(res);
    }
    async lookupPayout(input) {
        if (!this.config.accountNumber)
            return null;
        const query = new URLSearchParams({
            account_number: this.config.accountNumber,
            reference_id: input.payoutPublicId,
            count: '5',
        });
        const res = await this.request('GET', `/payouts?${query.toString()}`);
        const items = at(res, 'items');
        if (!Array.isArray(items) || items.length === 0)
            return null;
        const match = items.find((i) => asString(at(i, 'reference_id')) === input.payoutPublicId) ?? items[0];
        return this.toPayoutResult(match);
    }
    toPayoutResult(res) {
        const status = (asString(res.status) ?? '').toLowerCase();
        const providerTransferId = asString(res.id);
        if (status === 'processed')
            return { status: 'PAID', providerTransferId };
        if (status === 'failed' || status === 'rejected' || status === 'cancelled') {
            return {
                status: 'FAILED',
                providerTransferId,
                errorCode: asString(res.failure_reason) ?? status.toUpperCase(),
                reason: asString(res.failure_reason) ?? `Razorpay payout ${status}`,
            };
        }
        return { status: 'PROCESSING', providerTransferId };
    }
    async refund(input) {
        const body = {
            amount: Number(input.amountPaise),
            notes: { idempotencyKey: input.idempotencyKey, reason: input.reason.slice(0, 200) },
        };
        const res = await this.request('POST', `/payments/${encodeURIComponent(input.providerPaymentId)}/refund`, body);
        const status = (asString(res.status) ?? '').toLowerCase();
        return status === 'failed'
            ? {
                status: 'FAILED',
                providerRefundId: asString(res.id),
                reason: asString(res.failure_reason) ?? 'Razorpay refund failed',
            }
            : { status: 'SUCCEEDED', providerRefundId: asString(res.id) };
    }
    lookupRefund;
    buildSimulatedEvent(_order, _outcome) {
        throw new ApiError('VALIDATION_FAILED', 'Simulated events are not available on Razorpay');
    }
    authHeader() {
        return `Basic ${Buffer.from(`${this.config.keyId}:${this.config.keySecret}`).toString('base64')}`;
    }
    async request(method, path, body, extraHeaders = {}) {
        let res;
        try {
            res = await this.fetchImpl(`${this.baseUrl}${path}`, {
                method,
                headers: {
                    Authorization: this.authHeader(),
                    'Content-Type': 'application/json',
                    ...extraHeaders,
                },
                body: body ? JSON.stringify(body) : undefined,
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });
        }
        catch (e) {
            throw new ApiError('SERVICE_UNAVAILABLE', `Razorpay request failed: ${e.message || 'network error'}`);
        }
        const text = await res.text();
        let json = undefined;
        try {
            json = text ? JSON.parse(text) : undefined;
        }
        catch {
            json = undefined;
        }
        if (!res.ok) {
            const description = asString(at(json, 'error', 'description')) ??
                asString(at(json, 'error', 'reason')) ??
                `HTTP ${res.status}`;
            throw new ApiError(res.status >= 500 ? 'SERVICE_UNAVAILABLE' : 'VALIDATION_FAILED', `Razorpay: ${description}`);
        }
        if (typeof json !== 'object' || json === null) {
            throw new ApiError('SERVICE_UNAVAILABLE', 'Razorpay returned an unreadable response');
        }
        return json;
    }
}
//# sourceMappingURL=razorpay.adapter.js.map