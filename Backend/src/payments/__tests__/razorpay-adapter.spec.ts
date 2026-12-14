import { createHmac } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import { RazorpayPaymentGateway } from '../adapters/razorpay.adapter.js';

/**
 * The Razorpay adapter is tested against a fake `fetch` only — no SDK, no
 * network, no credentials. These tests pin the two things that can lose money:
 * the webhook signature check and the payout idempotency header.
 */

const SECRET = 'test-webhook-secret-value';

function gateway(fetchImpl: typeof fetch, extra: Partial<ConstructorParameters<typeof RazorpayPaymentGateway>[0]> = {}) {
  return new RazorpayPaymentGateway({
    keyId: 'rzp_test_key',
    keySecret: 'rzp_test_secret',
    webhookSecret: SECRET,
    accountNumber: '1234567890',
    fetchImpl,
    ...extra,
  });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function signed(body: unknown): string {
  return createHmac('sha256', SECRET).update(JSON.stringify(body)).digest('hex');
}

describe('RazorpayPaymentGateway', () => {
  it('creates a hosted payment link and returns it as the checkout URL', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ id: 'plink_123', short_url: 'https://rzp.io/l/abc', status: 'created' }),
    ) as unknown as typeof fetch;

    const result = await gateway(fetchImpl).createCollection({
      orderPublicId: 'ord_abc',
      amountPaise: 95000n,
      currency: 'INR',
      description: 'Event setup crew',
      idempotencyKey: 'co_ord_abc',
    });

    expect(result).toEqual({
      provider: 'razorpay',
      providerOrderId: 'plink_123',
      checkoutUrl: 'https://rzp.io/l/abc',
    });

    const [url, init] = (fetchImpl as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect(url).toBe('https://api.razorpay.com/v1/payment_links');
    expect(init.method).toBe('POST');
    const sent = JSON.parse(typeof init.body === 'string' ? init.body : '{}');
    expect(sent).toMatchObject({ amount: 95000, currency: 'INR', reference_id: 'ord_abc' });
    expect(sent.notes).toEqual({ orderPublicId: 'ord_abc' });
  });

  it('rejects a webhook whose signature does not match the raw body', () => {
    const gw = gateway(vi.fn() as unknown as typeof fetch);
    const body = JSON.stringify({ event: 'payment_link.paid', payload: {} });
    expect(() => gw.verifyWebhook({ 'x-razorpay-signature': 'deadbeef' }, body)).toThrow(ApiError);
    expect(() => gw.verifyWebhook({}, body)).toThrow(/Missing webhook signature/);
  });

  it('maps payment_link.paid onto PAYMENT_PAID with our provider order id and amount', () => {
    const gw = gateway(vi.fn() as unknown as typeof fetch);
    const body = {
      event: 'payment_link.paid',
      created_at: 1_700_000_000,
      payload: {
        payment_link: { entity: { id: 'plink_123', amount: 95000 } },
        payment: { entity: { id: 'pay_999', amount: 95000, status: 'captured' } },
      },
    };

    const event = gw.verifyWebhook(
      { 'x-razorpay-signature': signed(body), 'x-razorpay-event-id': 'evt_1' },
      JSON.stringify(body),
    );

    expect(event).toMatchObject({
      provider: 'razorpay',
      eventId: 'evt_1',
      type: 'PAYMENT_PAID',
      providerOrderId: 'plink_123',
      providerPaymentId: 'pay_999',
      amountPaise: '95000',
      currency: 'INR',
    });
  });

  it('maps an unsubscribed event to an ignorable pending event instead of throwing', () => {
    const gw = gateway(vi.fn() as unknown as typeof fetch);
    const body = { event: 'payout.processed', created_at: 1_700_000_000, payload: {} };
    const event = gw.verifyWebhook({ 'x-razorpay-signature': signed(body) }, JSON.stringify(body));
    expect(event.type).toBe('PAYMENT_PENDING');
    expect(event.providerOrderId).toContain('unhandled:');
  });

  it('sends the persisted idempotency key on a payout and maps processed to PAID', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 'pout_1', status: 'processed' })) as unknown as typeof fetch;

    const result = await gateway(fetchImpl).createPayout({
      payoutPublicId: 'po_abc',
      amountPaise: 71250n,
      currency: 'INR',
      recipientRef: 'fa_worker_1',
      description: 'SWON payout',
      idempotencyKey: 'po_po_abc',
    });

    expect(result).toEqual({ status: 'PAID', providerTransferId: 'pout_1' });

    const [, init] = (fetchImpl as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect((init.headers as Record<string, string>)['X-Payout-Idempotency']).toBe('po_po_abc');
    const sent = JSON.parse(typeof init.body === 'string' ? init.body : '{}');
    expect(sent).toMatchObject({
      account_number: '1234567890',
      fund_account_id: 'fa_worker_1',
      amount: 71250,
      reference_id: 'po_abc',
    });
  });

  it('treats queued/pending payouts as PROCESSING — never FAILED', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 'pout_2', status: 'queued' })) as unknown as typeof fetch;
    const result = await gateway(fetchImpl).createPayout({
      payoutPublicId: 'po_def',
      amountPaise: 5000n,
      currency: 'INR',
      recipientRef: 'fa_worker_1',
      description: 'x',
      idempotencyKey: 'po_po_def',
    });
    expect(result.status).toBe('PROCESSING');
  });

  it('refuses a payout when the worker has no beneficiary', async () => {
    await expect(
      gateway(vi.fn() as unknown as typeof fetch).createPayout({
        payoutPublicId: 'po_x',
        amountPaise: 100n,
        currency: 'INR',
        recipientRef: '',
        description: 'x',
        idempotencyKey: 'k',
      }),
    ).rejects.toThrow(/beneficiary/);
  });

  it('maps a provider 500 to a retryable SERVICE_UNAVAILABLE', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { description: 'server exploded' } }, 503),
    ) as unknown as typeof fetch;
    await expect(
      gateway(fetchImpl).createCollection({
        orderPublicId: 'ord_x',
        amountPaise: 100n,
        currency: 'INR',
        description: 'x',
        idempotencyKey: 'k',
      }),
    ).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
  });

  it('maps a provider 4xx rejection to VALIDATION_FAILED', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { description: 'amount too small' } }, 400),
    ) as unknown as typeof fetch;
    await expect(
      gateway(fetchImpl).createCollection({
        orderPublicId: 'ord_y',
        amountPaise: 100n,
        currency: 'INR',
        description: 'x',
        idempotencyKey: 'k',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('refunds a payment and reports the provider refund id', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 'rfnd_1', status: 'processed' })) as unknown as typeof fetch;
    const result = await gateway(fetchImpl).refund({
      orderPublicId: 'ord_abc',
      providerPaymentId: 'pay_999',
      amountPaise: 95000n,
      currency: 'INR',
      reason: 'job cancelled',
      idempotencyKey: 'rf_ord_abc',
    });
    expect(result).toEqual({ status: 'SUCCEEDED', providerRefundId: 'rfnd_1' });
    const [url] = (fetchImpl as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect(url).toContain('/payments/pay_999/refund');
  });

  it('does not offer a refund lookup it cannot answer safely', () => {
    expect(gateway(vi.fn() as unknown as typeof fetch).lookupRefund).toBeUndefined();
  });
});
