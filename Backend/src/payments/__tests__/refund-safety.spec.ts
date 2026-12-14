import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import configuration from '../../config/configuration.js';
import type { DispatcherService } from '../../notifications/dispatcher.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { DisabledPaymentGateway } from '../adapters/disabled-gateway.adapter.js';
import type { PaymentGatewayPort } from '../payment-gateway.port.js';
import type { PayoutQueueService } from '../payout-queue.service.js';
import { Phase1PaymentsService } from '../phase1-payments.service.js';

/**
 * P0-2 — refunds are recorded before the provider is called and are never sent
 * twice. P0-3 — the webhook records work instead of moving money.
 */

function refundHarness(
  opts: {
    refundThrows?: boolean;
    duplicateCreate?: boolean;
    casLoses?: boolean;
    lookupRefundResult?: { status: 'SUCCEEDED' | 'FAILED' | 'PROCESSING'; providerRefundId?: string; reason?: string } | null;
  } = {},
) {
  const order: Record<string, unknown> = {
    id: 4n,
    publicId: 'txn_1',
    kind: 'COLLECTION',
    status: 'PAID',
    grossPaise: 100_000n,
    commissionPaise: 10_000n,
    gatewayFeePaise: 0n,
    taxPaise: 0n,
    amountPaise: 100_000n,
    provider: 'mock',
    providerOrderId: 'po_1',
    providerPaymentId: 'pay_1',
    failureReason: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    paidAt: new Date('2026-10-01T00:05:00Z'),
    metadata: null,
    job: { publicId: 'job_1', title: 'Helper' },
    earnings: [],
    payouts: [],
    refund: null,
  };
  const sequence: string[] = [];
  const lookupCalls: unknown[] = [];
  const refundRow: Record<string, unknown> = {};

  const prisma = {
    paymentTransaction: {
      findUnique: vi.fn(async () => order),
      findUniqueOrThrow: vi.fn(async () => order),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        Object.assign(order, data);
        return order;
      }),
    },
    paymentRefund: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        sequence.push('db:refund-intent');
        if (opts.duplicateCreate) throw Object.assign(new Error('unique'), { code: 'P2002' });
        Object.assign(refundRow, data, { id: 11n });
        return { id: 11n };
      }),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        // Mirrors the DB: updates land on the refund row that exists, whether it
        // was created here or seeded as an existing refund.
        const target = (order.refund as Record<string, unknown> | null) ?? refundRow;
        Object.assign(target, data);
        return target;
      }),
      updateMany: vi.fn(
        async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          const target = (order.refund as Record<string, unknown> | null) ?? refundRow;
          if (opts.casLoses) return { count: 0 };
          if (where.attempts !== undefined && target.attempts !== where.attempts) return { count: 0 };
          if (where.reconcileRequired === false && target.reconcileRequired !== false) return { count: 0 };
          const inc = (data.attempts as { increment?: number } | undefined)?.increment ?? 0;
          target.attempts = (target.attempts as number) + inc;
          for (const [k, v] of Object.entries(data)) if (k !== 'attempts') target[k] = v;
          return { count: 1 };
        },
      ),
    },
    paymentRefundAttempt: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        sequence.push('db:refund-attempt');
        return data;
      }),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
    payout: { update: vi.fn(async () => ({})), updateMany: vi.fn(async () => ({ count: 0 })) },
    payoutJob: { updateMany: vi.fn(async () => ({ count: 0 })) },
    earning: { update: vi.fn(async () => ({})), updateMany: vi.fn(async () => ({ count: 0 })) },
    auditLog: { create: vi.fn(async () => ({})) },
    $transaction: vi.fn(async (arg: unknown) => {
      if (Array.isArray(arg)) return Promise.all(arg);
      return (arg as (tx: unknown) => Promise<unknown>)(prisma);
    }),
  };

  const gateway = {
    name: 'mock',
    available: true,
    createCollection: vi.fn(),
    verifyWebhook: vi.fn(),
    createPayout: vi.fn(),
    buildSimulatedEvent: vi.fn(),
    refund: vi.fn(async () => {
      sequence.push('provider:refund');
      if (opts.refundThrows) throw new Error('gateway timeout');
      return { status: 'SUCCEEDED', providerRefundId: 'rf_1' };
    }),
    lookupRefund: vi.fn(async (input: unknown) => {
      lookupCalls.push(input);
      return opts.lookupRefundResult ?? null;
    }),
  } as unknown as PaymentGatewayPort & { refund: ReturnType<typeof vi.fn> };

  const service = new Phase1PaymentsService(
    prisma as unknown as PrismaService,
    { enqueue: vi.fn() } as unknown as DispatcherService,
    gateway,
    { get: () => undefined } as unknown as ConfigService,
    { enqueueInTransaction: vi.fn() } as unknown as PayoutQueueService,
    { postInTransaction: vi.fn(async () => ({ posted: true })), post: vi.fn() } as never,
  );

  return { service, prisma, gateway, order, refundRow, sequence, lookupCalls };
}

describe('refunds — durable and idempotent (P0-2)', () => {
  it('records the refund intent in the database before calling the provider', async () => {
    const { service, sequence, order } = refundHarness();
    await service.refundCollection(1n, 'txn_1', 'Worker reported the job never started');

    expect(sequence.indexOf('db:refund-intent')).toBeGreaterThan(-1);
    expect(sequence.indexOf('db:refund-intent')).toBeLessThan(sequence.indexOf('provider:refund'));
    expect(order.status).toBe('REFUNDED');
  });

  it('returns the existing refund instead of sending a second one', async () => {
    const { service, gateway, order } = refundHarness();
    await service.refundCollection(1n, 'txn_1', 'Duplicate request');

    (order as { refund: unknown }).refund = {
      id: 11n,
      status: 'SUCCEEDED',
      reconcileRequired: false,
      idempotencyKey: 'rf_txn_1',
      attempts: 1,
    };
    await service.refundCollection(1n, 'txn_1', 'Duplicate request');

    expect(gateway.refund).toHaveBeenCalledTimes(1);
  });

  it('refuses to refund again while a previous outcome is unknown', async () => {
    const { service, gateway, order } = refundHarness();
    (order as { refund: unknown }).refund = {
      id: 11n,
      status: 'PENDING',
      reconcileRequired: true,
      idempotencyKey: 'rf_txn_1',
      attempts: 1,
    };

    await expect(service.refundCollection(1n, 'txn_1', 'Try again')).rejects.toMatchObject({
      code: 'STATE_INVALID',
    });
    expect(gateway.refund).not.toHaveBeenCalled();
  });

  it('marks an ambiguous provider failure as needing reconciliation, not as a retryable error', async () => {
    const { service, refundRow, prisma } = refundHarness({ refundThrows: true });

    await expect(service.refundCollection(1n, 'txn_1', 'Refund please')).rejects.toBeInstanceOf(ApiError);
    expect(refundRow.reconcileRequired).toBe(true);
    expect(refundRow.status).toBe('PENDING');
    expect(prisma.paymentRefundAttempt.create).toHaveBeenCalledTimes(1);
  });

  it('treats a concurrent duplicate insert as "already in progress" without calling the provider', async () => {
    const { service, gateway } = refundHarness({ duplicateCreate: true });

    await expect(service.refundCollection(1n, 'txn_1', 'Race')).rejects.toMatchObject({
      code: 'STATE_INVALID',
    });
    expect(gateway.refund).not.toHaveBeenCalled();
  });
});

describe('webhook isolation (P0-3)', () => {
  it('the webhook handler contains no direct transfer call', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../phase1-payments.service.ts', import.meta.url)),
      'utf8',
    );
    // Money only moves through the queue — a transfer re-added here would run
    // inside the provider's webhook request again.
    expect(source).not.toContain('createPayout(');
    expect(source).toContain('enqueueInTransaction');
  });
});

describe('production stays switched off (P0-4 / safety)', () => {
  it('cannot enable payouts while the provider adapter is disabled', () => {
    const keys = [
      'NODE_ENV',
      'PAYMENT_PROVIDER',
      'PAYOUTS_ENABLED',
      'PAYOUT_MAX_PAISE',
      'PAYOUT_DAILY_MAX_PAISE',
      'JWT_ACCESS_SECRET',
      'KYC_ID_SECRET',
      'PAYMENT_WEBHOOK_SECRET',
    ] as const;
    const saved: Record<string, string | undefined> = {};
    for (const k of keys) saved[k] = process.env[k];

    try {
      process.env.NODE_ENV = 'production';
      process.env.PAYMENT_PROVIDER = 'disabled';
      process.env.PAYOUTS_ENABLED = 'true'; // even an explicit opt-in is refused
      process.env.JWT_ACCESS_SECRET = 'x'.repeat(64);
      process.env.KYC_ID_SECRET = 'y'.repeat(64);
      process.env.PAYMENT_WEBHOOK_SECRET = 'z'.repeat(32);

      const cfg = configuration() as { payments: { payoutsEnabled: boolean } };
      expect(cfg.payments.payoutsEnabled).toBe(false);
      expect(new DisabledPaymentGateway().available).toBe(false);
    } finally {
      for (const k of keys) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }
  });

  it('defaults the limits to conservative paise values', () => {
    const keys = ['PAYOUT_MAX_PAISE', 'PAYOUT_DAILY_MAX_PAISE', 'PAYOUTS_ENABLED'] as const;
    const saved: Record<string, string | undefined> = {};
    for (const k of keys) saved[k] = process.env[k];

    try {
      for (const k of keys) delete process.env[k];
      process.env.JWT_ACCESS_SECRET = 'x'.repeat(64);
      process.env.KYC_ID_SECRET = 'y'.repeat(64);
      const cfg = configuration() as {
        payments: { payoutsEnabled: boolean; payoutMaxPaise: number; payoutDailyMaxPaise: number };
      };
      expect(cfg.payments.payoutsEnabled).toBe(false);
      expect(cfg.payments.payoutMaxPaise).toBe(500_000); // ₹5,000 per payout
      expect(cfg.payments.payoutDailyMaxPaise).toBe(5_000_000); // ₹50,000 per day
    } finally {
      for (const k of keys) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }
  });
});

describe('refunds — concurrent attempts and reconciliation (P0-2 hardening)', () => {
  it('lets only one caller open a new attempt on an existing refund (CAS)', async () => {
    const { service, gateway, order } = refundHarness({ casLoses: true });
    (order as { refund: unknown }).refund = {
      id: 11n,
      status: 'FAILED',
      reconcileRequired: false,
      idempotencyKey: 'rf_txn_1',
      attempts: 1,
    };

    await expect(service.refundCollection(1n, 'txn_1', 'Race')).rejects.toMatchObject({
      code: 'STATE_INVALID',
    });
    expect(gateway.refund).not.toHaveBeenCalled();
  });

  it('re-attempts after a definitive refusal under a new key', async () => {
    const { service, gateway, order } = refundHarness();
    (order as { refund: unknown }).refund = {
      id: 11n,
      status: 'FAILED',
      reconcileRequired: false,
      idempotencyKey: 'rf_txn_1',
      attempts: 1,
    };

    await service.refundCollection(1n, 'txn_1', 'Second attempt');
    expect(gateway.refund).toHaveBeenCalledTimes(1);
    // The provider caches its refusal per key, so a retry must use a fresh one.
    const [call] = gateway.refund.mock.calls;
    expect(call).toBeDefined();
    expect((call![0] as { idempotencyKey: string }).idempotencyKey).toBe('rf_txn_1_a2');
    expect(order.status).toBe('REFUNDED');
  });

  it('reconciles an unknown refund that the provider never received — no second refund', async () => {
    const { service, gateway, order, lookupCalls } = refundHarness({ lookupRefundResult: null });
    (order as { refund: unknown }).refund = {
      id: 11n,
      status: 'PENDING',
      reconcileRequired: true,
      idempotencyKey: 'rf_txn_1',
      attempts: 1,
      reason: 'Worker never started',
    };

    expect(await service.reconcileRefund(1n, 'txn_1')).toBe('RETRYABLE');
    expect(lookupCalls).toHaveLength(1);
    expect(gateway.refund).not.toHaveBeenCalled(); // reconciliation never refunds
    const row = (order as { refund: Record<string, unknown> }).refund;
    expect(row.status).toBe('FAILED');
    expect(row.reconcileRequired).toBe(false);
  });

  it('reconciles a refund the provider did process, without calling refund again', async () => {
    const { service, gateway, order } = refundHarness({
      lookupRefundResult: { status: 'SUCCEEDED', providerRefundId: 'rf_late' },
    });
    (order as { refund: unknown }).refund = {
      id: 11n,
      status: 'PENDING',
      reconcileRequired: true,
      idempotencyKey: 'rf_txn_1',
      attempts: 2,
      reason: 'Worker never started',
    };

    expect(await service.reconcileRefund(1n, 'txn_1')).toBe('REFUNDED');
    expect(gateway.refund).not.toHaveBeenCalled();
    expect(order.status).toBe('REFUNDED');
  });

  it('reports the real allocation amounts in the refund response', async () => {
    const { service, order } = refundHarness();
    (order as { earnings: unknown[] }).earnings = [
      {
        earningId: 9n,
        paymentTransactionId: 4n,
        amountPaise: 100_000n,
        grossPaise: 100_000n,
        commissionPaise: 5_000n,
        netPaise: 95_000n,
        earning: { id: 9n, publicId: 'earn_1', status: 'PROCESSING', worker: { publicId: 'wrk_1' } },
      },
    ];

    const dto = await service.refundCollection(1n, 'txn_1', 'Allocation check');
    const [first] = dto.allocations;
    expect(first).toBeDefined();
    expect(first!.grossPaise).toBe(100_000);
    expect(first!.commissionPaise).toBe(5_000);
    expect(first!.netPaise).toBe(95_000);
    expect(first!.workerPublicId).toBe('wrk_1');
  });
});
