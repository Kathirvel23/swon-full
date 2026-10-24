import { describe, expect, it } from 'vitest';

import configuration from '../../config/configuration.js';
import { ApiError } from '../../common/api-error.js';
import { DisabledPaymentGateway } from '../adapters/disabled-gateway.adapter.js';
import type { PaymentGatewayPort } from '../payment-gateway.port.js';

/**
 * Regression guard for the deployment blocker fixed on 2026-10-23: an unset
 * PAYMENT_PROVIDER resolved to 'mock', which threw in production and made the
 * whole API refuse to boot.
 */
describe('payment provider resolution (production boot safety)', () => {
  const KEYS = ['NODE_ENV', 'PAYMENT_PROVIDER', 'PAYMENT_WEBHOOK_SECRET', 'JWT_ACCESS_SECRET', 'KYC_ID_SECRET'] as const;
  const saved: Record<string, string | undefined> = {};
  const withEnv = <T>(env: Partial<Record<(typeof KEYS)[number], string | undefined>>, fn: () => T): T => {
    for (const key of KEYS) saved[key] = process.env[key];
    // configuration() fail-fasts on these two regardless of the provider under
    // test — supplied here so a failure can only come from payment resolution.
    process.env.JWT_ACCESS_SECRET = 'test'.repeat(16);
    process.env.KYC_ID_SECRET = 'test'.repeat(16);
    for (const key of KEYS) {
      // Only touch what the case explicitly mentions — the injected secrets and
      // any ambient value (e.g. PAYMENT_WEBHOOK_SECRET) must survive.
      if (!Object.prototype.hasOwnProperty.call(env, key)) continue;
      const value = env[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    try {
      return fn();
    } finally {
      for (const key of KEYS) {
        if (saved[key] === undefined) delete process.env[key];
        else process.env[key] = saved[key];
      }
    }
  };

  it('production with no PAYMENT_PROVIDER boots and resolves to disabled', () => {
    const cfg = withEnv({ NODE_ENV: 'production', PAYMENT_PROVIDER: undefined }, () => configuration());
    expect((cfg as { payments: { provider: string } }).payments.provider).toBe('disabled');
  });

  it('production still refuses the mock adapter', () => {
    expect(() =>
      withEnv({ NODE_ENV: 'production', PAYMENT_PROVIDER: 'mock' }, () => configuration()),
    ).toThrow(/mock is not allowed in production/);
  });

  it('development defaults to the mock adapter (dev flow unchanged)', () => {
    const cfg = withEnv({ NODE_ENV: 'development', PAYMENT_PROVIDER: undefined }, () => configuration());
    expect((cfg as { payments: { provider: string } }).payments.provider).toBe('mock');
  });

  it('an unsupported provider fails fast with a clear message', () => {
    expect(() =>
      withEnv({ NODE_ENV: 'development', PAYMENT_PROVIDER: 'razorpay' }, () => configuration()),
    ).toThrow(/is not supported/);
  });

  it('the disabled gateway refuses every money-moving operation', async () => {
    const gw: PaymentGatewayPort = new DisabledPaymentGateway();
    const cases: Array<() => unknown> = [
      () => gw.createCollection({ orderPublicId: 'o', amountPaise: 1n, currency: 'INR', description: 'd' }),
      () => gw.verifyWebhook({}, {}),
      () => gw.createPayout({ payoutPublicId: 'p', amountPaise: 1n, currency: 'INR', recipientRef: 'r', description: 'd' }),
      () => gw.refund({ orderPublicId: 'o', providerPaymentId: 'pp', amountPaise: 1n, currency: 'INR', reason: 'r' }),
      () => gw.buildSimulatedEvent({ providerOrderId: 'po', currency: 'INR' }, 'SUCCESS'),
    ];
    for (const run of cases) {
      try {
        await run();
        throw new Error('expected the disabled gateway to refuse');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).code).toBe('SERVICE_UNAVAILABLE');
      }
    }
  });
});
