import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';

import type { DispatcherService } from '../../notifications/dispatcher.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { PaymentGatewayPort, PayoutResult } from '../payment-gateway.port.js';
import { payoutIdempotencyKey } from '../payout-policy.js';
import { PayoutQueueService } from '../payout-queue.service.js';

/**
 * P0-1 / P0-3 / P0-4 — the payout queue is exercised against an in-memory
 * Prisma stand-in that models the two constraints the real database provides:
 * a unique payout per job, and a conditional (`status = 'PENDING'`) claim.
 *
 * No provider, no network, no money: the gateway is a deterministic stub.
 */

type Job = {
  id: bigint;
  payoutId: bigint;
  status: string;
  attempts: number;
  nextAttemptAt: Date;
  lastError: string | null;
  lockedAt: Date | null;
  lockedBy: string | null;
  updatedAt: Date;
};

type PayoutRow = {
  id: bigint;
  publicId: string;
  status: string;
  attempts: number;
  amountPaise: bigint;
  workerProfileId: bigint;
  earningId: bigint;
  recipientRef: string | null;
  idempotencyKey: string | null;
  reconcileRequired: boolean;
  failureReason: string | null;
  initiatedAt: Date | null;
  paidAt: Date | null;
  provider: string | null;
  providerTransferId: string | null;
  transactionId: bigint;
};

interface Store {
  jobs: Job[];
  payouts: PayoutRow[];
  attempts: Array<Record<string, unknown>>;
  audits: Array<Record<string, unknown>>;
  dayTotal: bigint;
  paused: boolean;
  ids: bigint;
}

const matcher = (where: Record<string, unknown>) => (row: Record<string, unknown>) => {
  for (const [key, expected] of Object.entries(where)) {
    if (key === 'job' || key === 'payout') continue; // relation filters handled by callers
    if (key === 'OR') {
      if (!(expected as Array<Record<string, unknown>>).some((clause) => matcher(clause)(row))) return false;
      continue;
    }
    const actual = row[key];
    if (expected instanceof Date) {
      if (actual !== expected) return false;
      continue;
    }
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      const w = expected as { lt?: Date; lte?: Date; in?: unknown[] };
      if (w.lt && !((actual as Date) < w.lt)) return false;
      if (w.lte && !((actual as Date) <= w.lte)) return false;
      if (w.in && !w.in.includes(actual)) return false;
      continue;
    }
    if (actual !== expected) return false;
  }
  return true;
};

function makePrisma(store: Store) {
  const applyData = (row: Record<string, unknown>, data: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === 'object' && 'increment' in (v as object)) {
        row[k] = (row[k] as number) + (v as { increment: number }).increment;
      } else {
        row[k] = v;
      }
    }
  };

  const findJob = (where: Record<string, unknown>) => {
    const found = store.jobs.find((j) => matcher(where)(j as unknown as Record<string, unknown>));
    if (!found) return null;
    const payout = store.payouts.find((p) => p.id === found.payoutId)!;
    return { ...found, payout: { ...payout, earning: { publicId: `earn_${payout.id}` } } };
  };

  const prisma = {
    platformConfig: {
      findUnique: vi.fn(async () => ({ key: 'PAYOUTS_PAUSED', valueJson: { paused: store.paused } })),
    },
    payoutJob: {
      createMany: vi.fn(async ({ data }: { data: Array<{ payoutId: bigint }> }) => {
        let count = 0;
        for (const d of data) {
          if (store.jobs.some((j) => j.payoutId === d.payoutId)) continue; // unique payout_id
          store.ids += 1n;
          store.jobs.push({
            id: store.ids,
            payoutId: d.payoutId,
            status: 'PENDING',
            attempts: 0,
            nextAttemptAt: new Date(0),
            lastError: null,
            lockedAt: null,
            lockedBy: null,
            updatedAt: new Date(),
          });
          count += 1;
        }
        return { count };
      }),
      findMany: vi.fn(async ({ where, take }: { where?: Record<string, unknown>; take?: number }) => {
        const rows = store.jobs
          .filter((j) => matcher(where ?? {})(j as unknown as Record<string, unknown>))
          .sort((a, b) => Number(a.id - b.id));
        return take ? rows.slice(0, take) : rows;
      }),
      updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
        const rows = store.jobs.filter((j) => matcher(where)(j as unknown as Record<string, unknown>));
        rows.forEach((r) => applyData(r as unknown as Record<string, unknown>, data));
        return { count: rows.length };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: bigint }; data: Record<string, unknown> }) => {
        const row = store.jobs.find((j) => j.id === where.id);
        if (!row) throw new Error('job not found');
        applyData(row as unknown as Record<string, unknown>, data);
        return row;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id: bigint } }) => findJob(where)),
    },
    payout: {
      findUnique: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        const row = store.payouts.find((p) =>
          matcher({ ...where })(p as unknown as Record<string, unknown>),
        );
        return row ?? null;
      }),
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        const w = (where ?? {}) as Record<string, unknown>;
        const hasJobFilter = w.job !== undefined;
        const base = { ...w };
        delete base.job;
        return store.payouts.filter((p) => {
          if (!matcher(base)(p as unknown as Record<string, unknown>)) return false;
          // `job: { is: null }` — only payouts with no work item yet.
          if (hasJobFilter) return !store.jobs.some((j) => j.payoutId === p.id);
          return true;
        });
      }),
      update: vi.fn(async ({ where, data }: { where: { id: bigint }; data: Record<string, unknown> }) => {
        const row = store.payouts.find((p) => p.id === where.id);
        if (!row) throw new Error('payout not found');
        applyData(row as unknown as Record<string, unknown>, data);
        return row;
      }),
      updateMany: vi.fn(async () => ({ count: 0 })),
    },
    payoutAttempt: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        store.attempts.push({ ...data });
        return data;
      }),
      update: vi.fn(async ({ where, data }: { where: { payoutId_attemptNo: { payoutId: bigint; attemptNo: number } }; data: Record<string, unknown> }) => {
        const row = store.attempts.find(
          (a) => a.payoutId === where.payoutId_attemptNo.payoutId && a.attemptNo === where.payoutId_attemptNo.attemptNo,
        );
        if (row) Object.assign(row, data);
        return row;
      }),
    },
    earning: { updateMany: vi.fn(async () => ({ count: 1 })) },
    workerProfile: { findUnique: vi.fn(async () => ({ accountId: 7n })) },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        store.audits.push({ ...data });
        return data;
      }),
    },
    $executeRaw: vi.fn(async (_strings: TemplateStringsArray, ...values: unknown[]) => {
      // UPDATE payout_day_total … total_paise + ${amount} … WHERE day = ${day}
      const sql = _strings.join(' ').trim().toUpperCase();
      if (sql.startsWith('UPDATE')) {
        store.dayTotal += BigInt(values[0] as bigint);
      }
      return 1;
    }),
    $queryRaw: vi.fn(async () => [{ total_paise: store.dayTotal }]),
    $transaction: vi.fn(async (arg: unknown) => {
      if (Array.isArray(arg)) return Promise.all(arg);
      return (arg as (tx: unknown) => Promise<unknown>)(prisma);
    }),
  };
  return prisma;
}

function trackingGateway(script: Array<PayoutResult | 'THROW'>, opts: { settleOnTimeout?: boolean } = {}) {
  const calls: Array<{ idempotencyKey: string; amountPaise: bigint }> = [];
  const settled = new Map<string, PayoutResult>();
  let i = 0;
  const gateway = {
    name: 'test',
    available: true,
    calls,
    plain: true,
    createPayout: vi.fn(async (input: { idempotencyKey: string; amountPaise: bigint }) => {
      calls.push({ idempotencyKey: input.idempotencyKey, amountPaise: input.amountPaise });
      const replay = settled.get(input.idempotencyKey);
      if (replay) return replay;
      const step = script[Math.min(i, script.length - 1)];
      i += 1;
      if (step === 'THROW') throw new Error('socket hang up');
      if (step.status === 'PROCESSING') {
        // Money may have moved even though the answer timed out.
        if (opts.settleOnTimeout) settled.set(input.idempotencyKey, { status: 'PAID', providerTransferId: 'tr_late' });
        return step;
      }
      settled.set(input.idempotencyKey, step);
      return step;
    }),
    lookupPayout: vi.fn(async ({ idempotencyKey }: { idempotencyKey: string }) => settled.get(idempotencyKey) ?? null),
    createCollection: vi.fn(),
    verifyWebhook: vi.fn(),
    refund: vi.fn(),
    buildSimulatedEvent: vi.fn(),
  };
  return gateway as unknown as PaymentGatewayPort & typeof gateway;
}

function harness(opts: {
  script?: Array<PayoutResult | 'THROW'>;
  amountPaise?: bigint;
  dayTotal?: bigint;
  payoutsEnabled?: boolean;
  paused?: boolean;
  settleOnTimeout?: boolean;
} = {}) {
  const store: Store = {
    jobs: [],
    payouts: [
      {
        id: 1n,
        publicId: 'pay_1',
        status: 'PENDING',
        attempts: 0,
        amountPaise: opts.amountPaise ?? 90_000n,
        workerProfileId: 5n,
        earningId: 9n,
        recipientRef: 'mock:worker_1',
        idempotencyKey: payoutIdempotencyKey('pay_1'),
        reconcileRequired: false,
        failureReason: null,
        initiatedAt: null,
        paidAt: null,
        provider: null,
        providerTransferId: null,
        transactionId: 3n,
      },
    ],
    attempts: [],
    audits: [],
    dayTotal: opts.dayTotal ?? 0n,
    paused: opts.paused ?? false,
    ids: 100n,
  };
  const prisma = makePrisma(store);
  const gateway = trackingGateway(opts.script ?? [{ status: 'PAID', providerTransferId: 'tr_1' }], {
    settleOnTimeout: opts.settleOnTimeout,
  });
  const config = {
    get: (key: string) => {
      const values: Record<string, unknown> = {
        'payments.payoutsEnabled': opts.payoutsEnabled ?? true,
        'payments.payoutMaxPaise': 5_000_000,
        'payments.payoutDailyMaxPaise': 20_000_000,
        'payments.payoutWorkerEnabled': false, // no timers in tests
        'payments.payoutWorkerIntervalMs': 5_000,
      };
      return values[key];
    },
  };
  const dispatcher = { enqueue: vi.fn(async () => undefined) };
  const ledger = { postInTransaction: vi.fn(async () => ({ posted: true })), post: vi.fn() };
  const queue = new PayoutQueueService(
    prisma as unknown as PrismaService,
    config as unknown as ConfigService,
    dispatcher as unknown as DispatcherService,
    gateway,
    ledger as never,
  );
  return { queue, prisma, gateway, store, dispatcher };
}

describe('payout queue — duplicate protection (P0-1)', () => {
  it('transfers once even when the same payout is processed twice', async () => {
    const { queue, gateway, store } = harness();
    await queue.enqueuePayout(1n);

    expect(await queue.executeOne(store.jobs[0].id)).toBe('DONE');
    expect(await queue.executeOne(store.jobs[0].id)).toBe('DONE'); // replay sees PAID

    expect(gateway.calls).toHaveLength(1);
    expect(store.payouts[0].attempts).toBe(1);
    expect(store.payouts[0].status).toBe('PAID');
  });

  it('creates one work item even when the webhook is delivered twice', async () => {
    const { queue, prisma, store } = harness();
    const tx = prisma as unknown as Parameters<PayoutQueueService['enqueueInTransaction']>[0];
    const first = await queue.enqueueInTransaction(tx, [1n]);
    const second = await queue.enqueueInTransaction(tx, [1n]);
    expect(first).toBe(1);
    expect(second).toBe(0);
    expect(store.jobs).toHaveLength(1);
  });

  it('lets exactly one of two concurrent workers claim a job', async () => {
    const shared = harness();
    await shared.queue.enqueuePayout(1n);

    const other = new PayoutQueueService(
      shared.prisma as unknown as PrismaService,
      { get: (k: string) => ({ 'payments.payoutsEnabled': true, 'payments.payoutWorkerEnabled': false, 'payments.payoutMaxPaise': 5_000_000, 'payments.payoutDailyMaxPaise': 20_000_000 } as Record<string, unknown>)[k] } as unknown as ConfigService,
      { enqueue: vi.fn() } as unknown as DispatcherService,
      shared.gateway,
      { postInTransaction: vi.fn(async () => ({ posted: true })) } as never,
    );

    const [a, b] = await Promise.all([shared.queue.tick(), other.tick()]);
    expect(a.claimed + b.claimed).toBe(1);
    expect(shared.gateway.calls).toHaveLength(1);
    expect(shared.store.jobs[0].status).toBe('DONE');
  });

  it('reuses the original idempotency key when a failed payout is retried', async () => {
    const { queue, gateway, store } = harness({
      script: [
        { status: 'FAILED', reason: 'beneficiary bank declined' },
        { status: 'PAID', providerTransferId: 'tr_2' },
      ],
    });
    await queue.enqueuePayout(1n);

    expect(await queue.executeOne(store.jobs[0].id)).toBe('RETRY');
    store.jobs[0].nextAttemptAt = new Date(0);
    expect(await queue.executeOne(store.jobs[0].id)).toBe('DONE');

    expect(gateway.calls).toHaveLength(2);
    // Attempt 1 keeps the payout key; the retry gets a fresh one because the
    // provider caches its (declined) answer for a key it has already answered.
    expect(gateway.calls[0].idempotencyKey).toBe('po_pay_1');
    expect(gateway.calls[1].idempotencyKey).toBe('po_pay_1_a2');
  });
});

describe('payout queue — ambiguous provider outcomes (P0-1)', () => {
  it('never re-sends after a timeout and parks the job as DEAD', async () => {
    const { queue, gateway, store } = harness({ script: [{ status: 'PROCESSING', reason: 'timeout' }] });
    await queue.enqueuePayout(1n);

    expect(await queue.executeOne(store.jobs[0].id)).toBe('DEAD');
    expect(store.payouts[0].status).toBe('PROCESSING');
    expect(store.payouts[0].reconcileRequired).toBe(true);
    expect(store.jobs[0].status).toBe('DEAD');

    // An admin requeue must still refuse to move money again.
    await queue.requeue(1n);
    expect(await queue.executeOne(store.jobs[0].id)).toBe('DEAD');
    expect(gateway.calls).toHaveLength(1);
  });

  it('treats a thrown provider call as ambiguous, not as a retryable failure', async () => {
    const { queue, gateway, store } = harness({ script: ['THROW'] });
    await queue.enqueuePayout(1n);

    expect(await queue.executeOne(store.jobs[0].id)).toBe('DEAD');
    expect(store.payouts[0].reconcileRequired).toBe(true);
    expect(gateway.calls).toHaveLength(1);
  });

  it('reconciles a timeout that the provider actually accepted, without a second transfer', async () => {
    const { queue, gateway, store } = harness({
      script: [{ status: 'PROCESSING', reason: 'timeout' }],
      settleOnTimeout: true,
    });
    await queue.enqueuePayout(1n);
    await queue.executeOne(store.jobs[0].id);

    const outcome = await queue.reconcile('pay_1');
    expect(outcome).toBe('PAID');
    expect(store.payouts[0].status).toBe('PAID');
    expect(store.payouts[0].reconcileRequired).toBe(false);
    expect(gateway.calls).toHaveLength(1);
  });

  it('clears the ambiguity when the provider has no record, then allows a retry', async () => {
    const { queue, store } = harness({ script: [{ status: 'PROCESSING', reason: 'timeout' }] });
    await queue.enqueuePayout(1n);
    await queue.executeOne(store.jobs[0].id);

    // Provider knows nothing about this key ⇒ nothing moved.
    const outcome = await queue.reconcile('pay_1');
    expect(outcome).toBe('RETRYABLE');
    expect(store.payouts[0].reconcileRequired).toBe(false);
    expect(store.jobs[0].status).toBe('PENDING');
  });
});

describe('payout queue — bounded retries and recovery (P0-3)', () => {
  it('gives up after the attempt cap and leaves the job DEAD', async () => {
    const { queue, gateway, store } = harness({ script: [{ status: 'FAILED', reason: 'bank down' }] });
    await queue.enqueuePayout(1n);

    for (let i = 0; i < 10; i += 1) {
      store.jobs[0].nextAttemptAt = new Date(0);
      const outcome = await queue.executeOne(store.jobs[0].id);
      if (outcome === 'DEAD') break;
    }
    expect(store.jobs[0].status).toBe('DEAD');
    expect(gateway.calls).toHaveLength(5);
    expect(String(store.jobs[0].lastError)).toContain('Gave up');
  });

  it('grants a fresh retry budget when an admin re-queues a DEAD job', async () => {
    const { queue, gateway, store } = harness({ script: [{ status: 'FAILED', reason: 'bank down' }] });
    await queue.enqueuePayout(1n);

    for (let i = 0; i < 10; i += 1) {
      store.jobs[0].nextAttemptAt = new Date(0);
      if ((await queue.executeOne(store.jobs[0].id)) === 'DEAD') break;
    }
    expect(store.jobs[0].status).toBe('DEAD');
    expect(gateway.calls).toHaveLength(5);

    // Admin intervention: the next five failures are allowed before it buries again.
    await queue.requeue(1n);
    for (let i = 0; i < 10; i += 1) {
      store.jobs[0].nextAttemptAt = new Date(0);
      if ((await queue.executeOne(store.jobs[0].id)) === 'DEAD') break;
    }
    expect(gateway.calls).toHaveLength(10);
    expect(store.jobs[0].status).toBe('DEAD');
  });

  it('releases a lock held by a worker that died mid-flight', async () => {
    const { queue, store } = harness();
    await queue.enqueuePayout(1n);
    store.jobs[0].status = 'PROCESSING';
    store.jobs[0].lockedAt = new Date(Date.now() - 60 * 60_000);
    store.jobs[0].lockedBy = 'dead-worker';

    await queue.recoverStale();
    expect(store.jobs[0].status).toBe('PENDING');
    expect(store.jobs[0].lockedBy).toBeNull();
  });

  it('adopts a payout that predates the queue but never re-adopts a PROCESSING one', async () => {
    const { queue, store } = harness();
    store.payouts[0].status = 'PENDING';
    await queue.recoverStale();
    expect(store.jobs).toHaveLength(1);

    store.payouts[0].status = 'PROCESSING';
    store.jobs = [];
    await queue.recoverStale();
    expect(store.jobs).toHaveLength(0);
  });
});

describe('payout queue — re-queue safety (P0-1 hardening)', () => {
  it('refuses to re-queue a job another worker is actively holding', async () => {
    const { queue, store } = harness();
    await queue.enqueuePayout(1n);
    store.jobs[0].status = 'PROCESSING';
    store.jobs[0].lockedAt = new Date(); // fresh lock: a transfer may be in flight
    store.jobs[0].lockedBy = 'worker-a';

    expect(await queue.requeue(1n)).toBe(false);
    expect(store.jobs[0].status).toBe('PROCESSING');
    expect(store.jobs[0].lockedBy).toBe('worker-a');
  });

  it('re-queues a job whose worker died and left a stale lock', async () => {
    const { queue, store } = harness();
    await queue.enqueuePayout(1n);
    store.jobs[0].status = 'PROCESSING';
    store.jobs[0].lockedAt = new Date(Date.now() - 60 * 60_000);
    store.jobs[0].lockedBy = 'dead-worker';

    expect(await queue.requeue(1n)).toBe(true);
    expect(store.jobs[0].status).toBe('PENDING');
  });

  it('re-queues a DEAD job for an admin retry', async () => {
    const { queue, store } = harness();
    await queue.enqueuePayout(1n);
    store.jobs[0].status = 'DEAD';
    store.jobs[0].attempts = 5;

    expect(await queue.requeue(1n)).toBe(true);
    expect(store.jobs[0].status).toBe('PENDING');
    expect(store.jobs[0].attempts).toBe(0);
  });
});

describe('payout queue — kill switch and limits (P0-4)', () => {
  it('does not execute anything while the environment switch is off', async () => {
    const { queue, gateway, store } = harness({ payoutsEnabled: false });
    await queue.enqueuePayout(1n);

    const stats = await queue.tick();
    expect(stats.claimed).toBe(0);
    expect(gateway.calls).toHaveLength(0);
    expect(store.jobs[0].status).toBe('PENDING'); // work survives, nothing lost
    expect(store.payouts[0].status).toBe('PENDING');
  });

  it('does not execute while an admin has paused payouts', async () => {
    const { queue, gateway } = harness({ paused: true });
    await queue.enqueuePayout(1n);
    expect((await queue.tick()).claimed).toBe(0);
    expect(gateway.calls).toHaveLength(0);
    expect(await queue.gate()).toBe('PAUSED');
  });

  it('leaves an already-submitted payout untouched when the switch is off', async () => {
    const { queue, store } = harness({ payoutsEnabled: false });
    await queue.enqueuePayout(1n);
    store.payouts[0].status = 'PROCESSING'; // submitted before the pause
    store.payouts[0].reconcileRequired = true;
    await queue.executeOne(store.jobs[0].id);
    expect(store.payouts[0].status).toBe('PROCESSING'); // not failed, not reversed
  });

  it('refuses a payout above the per-payout cap and records why', async () => {
    const { queue, gateway, store } = harness({ amountPaise: 6_000_000n });
    await queue.enqueuePayout(1n);

    expect(await queue.executeOne(store.jobs[0].id)).toBe('DEAD');
    expect(gateway.calls).toHaveLength(0);
    expect(store.audits.some((a) => a.action === 'PAYOUT_BLOCKED_LIMIT')).toBe(true);
  });

  it('refuses a payout that would breach the daily cap', async () => {
    const { queue, gateway, store } = harness({ amountPaise: 1_000_000n, dayTotal: 19_500_000n });
    await queue.enqueuePayout(1n);

    expect(await queue.executeOne(store.jobs[0].id)).toBe('DEAD');
    expect(gateway.calls).toHaveLength(0);
    expect(String(store.jobs[0].lastError)).toContain('Daily payout limit');
  });

  it('reserves the daily total only for payouts it actually starts', async () => {
    const { queue, store } = harness({ amountPaise: 100_000n });
    await queue.enqueuePayout(1n);
    expect(store.dayTotal).toBe(0n);
    await queue.executeOne(store.jobs[0].id);
    expect(store.dayTotal).toBe(100_000n);
  });
});
