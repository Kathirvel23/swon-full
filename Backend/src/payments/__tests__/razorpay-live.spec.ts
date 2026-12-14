import { config as loadEnv } from 'dotenv';
import { describe, expect, it } from 'vitest';

import { RazorpayPaymentGateway } from '../adapters/razorpay.adapter.js';

/**
 * LIVE smoke test — never runs by default.
 *
 *   RUN_LIVE_RAZORPAY=1 npx vitest run src/payments/__tests__/razorpay-live.spec.ts
 *
 * It creates a ₹1 payment link on the real account (no money moves, nothing is
 * charged), asserts the adapter parsed it, then cancels the link immediately so
 * no payable artefact is left behind. The webhook path is NOT exercised here —
 * that needs the dashboard URL and a real payment.
 */

loadEnv();

const enabled = process.env.RUN_LIVE_RAZORPAY === '1';

describe.skipIf(!enabled)('Razorpay live adapter (opt-in)', () => {
  const gw = new RazorpayPaymentGateway({
    keyId: process.env.RAZORPAY_KEY_ID ?? '',
    keySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? 'live-smoke-webhook-secret',
    baseUrl: process.env.RAZORPAY_BASE_URL,
  });

  it('creates and cancels a ₹1 payment link with real credentials', async () => {
    const created = await gw.createCollection({
      orderPublicId: `smoke_${Date.now()}`,
      amountPaise: 100n,
      currency: 'INR',
      description: 'SWON adapter smoke test — cancels itself',
      idempotencyKey: `smoke_${Date.now()}`,
    });

    expect(created.provider).toBe('razorpay');
    expect(created.providerOrderId).toMatch(/^plink_/);
    expect(created.checkoutUrl).toMatch(/^https:\/\//);

    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
    ).toString('base64');
    const cancel = await fetch(
      `${process.env.RAZORPAY_BASE_URL ?? 'https://api.razorpay.com/v1'}/payment_links/${created.providerOrderId}/cancel`,
      { method: 'POST', headers: { Authorization: `Basic ${auth}` } },
    );
    expect(cancel.ok).toBe(true);
  }, 30_000);
});
