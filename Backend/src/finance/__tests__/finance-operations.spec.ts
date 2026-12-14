import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AdjustmentService } from '../../ledger/adjustment.service.js';
import { FinancialPeriodService } from '../financial-period.service.js';
import { OpsAlertService } from '../ops-alert.service.js';
import { RunLockService } from '../ops-run-lock.service.js';

/**
 * Phase 3 — adjustments, monthly close, alerting and the single-flight lock.
 * These are the controls that decide whether an operator can quietly change the
 * books; each test asserts the refusal as hard as the happy path.
 */

function fakeConfig(values: Record<string, string | number> = {}) {
  return { get: (key: string) => values[key] } as never;
}

function adjustmentHarness(opts: { periodClosed?: boolean } = {}) {
  const rows: Array<Record<string, unknown>> = [];
  const audits: Array<Record<string, unknown>> = [];
  const events: Array<Record<string, unknown>> = [];

  const prisma = {
    financialAdjustment: {
      findUnique: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        if (where.idempotencyKey) return rows.find((r) => r.idempotencyKey === where.idempotencyKey) ?? null;
        if (where.publicId) return rows.find((r) => r.publicId === where.publicId) ?? null;
        return null;
      }),
      findUniqueOrThrow: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        const row = rows.find((r) => r.id === where.id || r.publicId === where.publicId);
        if (!row) throw new Error('not found');
        return row;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: BigInt(rows.length + 1),
          publicId: `adj_${rows.length + 1}`,
          createdAt: new Date(),
          postedAt: null,
          ledgerEventPublicId: null,
          reversalEventPublicId: null,
          approvedByAccountId: null,
          approvedAt: null,
          note: null,
          ...data,
        };
        rows.push(row);
        return row;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: bigint }; data: Record<string, unknown> }) => {
        const row = rows.find((r) => r.id === where.id)!;
        Object.assign(row, data);
        return row;
      }),
      updateMany: vi.fn(
        async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          const row = rows.find(
            (r) => r.id === where.id && (where.status === undefined || r.status === where.status),
          );
          if (!row) return { count: 0 };
          Object.assign(row, data);
          return { count: 1 };
        },
      ),
      findMany: vi.fn(async () => rows),
    },
    financialPeriod: {
      findUnique: vi.fn(async () => (opts.periodClosed ? { status: 'CLOSED' } : null)),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        audits.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma)),
  };

  const ledger = {
    postInTransaction: vi.fn(async (_tx: unknown, event: Record<string, unknown>) => {
      events.push(event);
      return { posted: true, eventPublicId: `le_adj_${events.length}` };
    }),
  };

  const service = new AdjustmentService(
    prisma as unknown as PrismaService,
    fakeConfig({ 'finance.adjustmentApprovalThresholdPaise': 500_000, 'finance.adjustmentMaxPaise': 10_000_000 }),
    ledger as never,
  );
  return { service, rows, events, audits, prisma };
}

const validRequest = {
  type: 'EMPLOYER_RECEIVABLE_COLLECTED',
  amountPaise: '17500',
  referencePublicId: 'txn_manual_1',
  reason: 'Employer paid the outstanding commission by bank transfer',
  idempotencyKey: 'adj-key-0001',
};

describe('adjustments (Phase 3.3)', () => {
  it('refuses any type that has no approved accounting treatment', async () => {
    const h = adjustmentHarness();
    await expect(
      h.service.request(1n, { ...validRequest, type: 'RECEIVABLE_WRITE_OFF' }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(h.rows).toHaveLength(0);
  });

  it('posts a small adjustment immediately with the fixed debit/credit pair', async () => {
    const h = adjustmentHarness();
    const result = await h.service.request(1n, validRequest);

    expect(result.duplicate).toBe(false);
    expect(result.adjustment.status).toBe('POSTED');
    const legs = h.events[0]!.legs as Array<{ account: string; direction: string; amountPaise: bigint }>;
    expect(legs).toEqual([
      { account: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 17_500n },
      { account: 'EMPLOYER_RECEIVABLE', direction: 'CREDIT', amountPaise: 17_500n },
    ]);
    expect(h.events[0]!.eventType).toBe('ADJUSTMENT');
    expect(h.audits[0]).toMatchObject({ action: 'ADJUSTMENT_POSTED' });
  });

  it('requires a second admin for a material amount and forbids self-approval', async () => {
    const h = adjustmentHarness();
    const result = await h.service.request(7n, { ...validRequest, amountPaise: '900000' });

    expect(result.adjustment.status).toBe('PENDING_APPROVAL');
    expect(h.events).toHaveLength(0);

    await expect(h.service.approve(7n, result.adjustment.publicId, 'self')).rejects.toBeInstanceOf(ApiError);
    expect(h.events).toHaveLength(0);

    const approved = await h.service.approve(8n, result.adjustment.publicId, 'Checked the bank statement');
    expect(approved.status).toBe('POSTED');
    expect(approved.approvedBy).toBe('8');
    expect(h.events).toHaveLength(1);
  });

  it('is idempotent — the same key never posts twice', async () => {
    const h = adjustmentHarness();
    await h.service.request(1n, validRequest);
    const replay = await h.service.request(1n, validRequest);

    expect(replay.duplicate).toBe(true);
    expect(h.events).toHaveLength(1);
    expect(h.rows).toHaveLength(1);
  });

  it('reverses by posting a compensating event, never by editing', async () => {
    const h = adjustmentHarness();
    const created = await h.service.request(1n, validRequest);

    const reversed = await h.service.reverse(9n, created.adjustment.publicId, 'Commission was never received');
    expect(reversed.status).toBe('REVERSED');
    expect(h.events).toHaveLength(2);
    const legs = h.events[1]!.legs as Array<{ account: string; direction: string }>;
    expect(legs).toEqual([
      { account: 'EMPLOYER_RECEIVABLE', direction: 'DEBIT', amountPaise: 17_500n },
      { account: 'PLATFORM_CLEARING', direction: 'CREDIT', amountPaise: 17_500n },
    ]);
    expect(String((h.rows[0] as { status: string }).status)).toBe('REVERSED');
  });

  it('refuses to touch a closed period', async () => {
    const h = adjustmentHarness({ periodClosed: true });
    await expect(h.service.request(1n, validRequest)).rejects.toBeInstanceOf(ApiError);
  });

  it('rejects non-integer or non-positive amounts', async () => {
    for (const amount of ['12.50', '-5', '0', 'abc']) {
      const h = adjustmentHarness();
      await expect(h.service.request(1n, { ...validRequest, amountPaise: amount })).rejects.toBeInstanceOf(ApiError);
    }
  });
});

// ------------------------------------------------------------------ periods

function periodHarness(input: { debit: bigint; credit: bigint; stored?: Record<string, unknown> | null }) {
  const updates: Array<Record<string, unknown>> = [];
  const prisma = {
    ledgerEntry: {
      groupBy: vi.fn(async ({ where }: { where: { event?: { occurredAt?: { lt?: Date; gte?: Date } } } }) => {
        const isOpening = where.event?.occurredAt?.lt !== undefined && where.event?.occurredAt?.gte === undefined;
        if (isOpening) {
          return [
            { accountCode: 'PLATFORM_CLEARING', direction: 'DEBIT', _sum: { amountPaise: 40_000n } },
            { accountCode: 'PLATFORM_REVENUE', direction: 'CREDIT', _sum: { amountPaise: 40_000n } },
          ];
        }
        return [
          { accountCode: 'PLATFORM_CLEARING', direction: 'DEBIT', _sum: { amountPaise: input.debit } },
          { accountCode: 'WORKER_PAYABLE', direction: 'CREDIT', _sum: { amountPaise: input.credit } },
        ];
      }),
      count: vi.fn(async () => 5),
    },
    ledgerEvent: { count: vi.fn(async () => 3) },
    opsAlert: { count: vi.fn(async () => 0) },
    providerSettlementItem: {
      count: vi.fn(async () => 0),
      findMany: vi.fn(async () => []),
    },
    paymentTransaction: { count: vi.fn(async () => 2) },
    payoutJob: { count: vi.fn(async () => 0) },
    financialPeriod: {
      findUnique: vi.fn(async () => (input.stored as never) ?? null),
      upsert: vi.fn(async () => ({ id: 1n, publicId: 'fp_1' })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        updates.push(data);
        return { publicId: 'fp_1', ...data };
      }),
    },
    auditLog: { create: vi.fn(async () => ({})) },
  };
  const integrity = { run: vi.fn(async () => ({ issueCount: 0 })) };
  return {
    service: new FinancialPeriodService(
      prisma as unknown as PrismaService,
      integrity as never,
    ),
    prisma,
    updates,
  };
}

describe('monthly close (Phase 3.4)', () => {
  it('computes opening balances, period movement and a balanced trial balance', async () => {
    const h = periodHarness({ debit: 100_000n, credit: 100_000n });
    const report = await h.service.report('2026-10', { skipIntegrity: true });

    const clearing = report.accounts.find((a) => a.accountCode === 'PLATFORM_CLEARING')!;
    expect(clearing.openingPaise).toBe('40000');
    expect(clearing.debitPaise).toBe('100000');
    expect(clearing.closingPaise).toBe('140000');
    expect(report.trialBalance.balanced).toBe(true);
    expect(report.timezone).toBe('Asia/Kolkata');
    expect(report.source).toBe('LIVE');
  });

  it('uses IST month boundaries, not UTC', async () => {
    const h = periodHarness({ debit: 0n, credit: 0n });
    const { startAt, endAt } = h.service.periodBounds('2026-10');
    // 2026-10-01T00:00 IST == 2026-09-30T18:30Z
    expect(startAt.toISOString()).toBe('2026-09-30T18:30:00.000Z');
    expect(endAt.toISOString()).toBe('2026-10-31T18:30:00.000Z');
  });

  it('refuses to close when the trial balance does not balance', async () => {
    const h = periodHarness({ debit: 100_000n, credit: 90_000n });
    await expect(h.service.close(1n, '2026-10')).rejects.toBeInstanceOf(ApiError);
    expect(h.updates).toHaveLength(0);
  });

  it('closes by snapshotting the totals and audits it', async () => {
    const h = periodHarness({ debit: 100_000n, credit: 100_000n });
    const result = await h.service.close(1n, '2026-10');

    expect(result.status).toBe('CLOSED');
    expect(h.updates[0]).toMatchObject({ status: 'CLOSED' });
    expect((h.updates[0]!.totals as { status: string }).status).toBe('CLOSED');
  });

  it('re-close is idempotent when nothing changed, and refused when something did', async () => {
    const same = periodHarness({
      debit: 100_000n,
      credit: 100_000n,
      stored: {
        status: 'CLOSED',
        totals: {
          periodKey: '2026-10',
          status: 'CLOSED',
          accounts: [{ accountCode: 'PLATFORM_CLEARING' }],
          trialBalance: { debitPaise: '100000', creditPaise: '100000', balanced: true, closingSumPaise: '0' },
          provenance: {},
          exceptions: {},
        },
      },
    });
    const idempotent = await same.service.close(1n, '2026-10');
    expect(idempotent.idempotent).toBe(true);

    const changed = periodHarness({
      debit: 120_000n,
      credit: 120_000n,
      stored: {
        status: 'CLOSED',
        totals: {
          periodKey: '2026-10',
          status: 'CLOSED',
          accounts: [],
          trialBalance: { debitPaise: '100000', creditPaise: '100000', balanced: true, closingSumPaise: '0' },
          provenance: {},
          exceptions: {},
        },
      },
    });
    await expect(changed.service.close(1n, '2026-10')).rejects.toBeInstanceOf(ApiError);
  });

  it('returns the stored snapshot for a closed period instead of recomputing', async () => {
    const h = periodHarness({
      debit: 999n,
      credit: 999n,
      stored: {
        status: 'CLOSED',
        closedAt: new Date('2026-11-02T10:00:00Z'),
        closedByAccountId: 4n,
        totals: {
          periodKey: '2026-10',
          status: 'CLOSED',
          accounts: [],
          trialBalance: { debitPaise: '100000', creditPaise: '100000', balanced: true },
          provenance: { ledgerEvents: 3, ledgerEntries: 2 },
          exceptions: { openAlerts: 0 },
        },
      },
    });
    const report = await h.service.report('2026-10');
    expect(report.source).toBe('SNAPSHOT');
    expect(report.trialBalance.debitPaise).toBe('100000');
    expect(h.prisma.ledgerEntry.groupBy).not.toHaveBeenCalled();
  });

  it('reports ledger provenance as an entry count, not an account count (QA-04)', async () => {
    const h = periodHarness({ debit: 100_000n, credit: 100_000n });
    const report = await h.service.report('2026-10', { skipIntegrity: true });

    // The harness returns 5 entries while only three accounts show movement, so
    // an implementation that counted accounts cannot pass this assertion.
    const accountsWithMovement = report.accounts.filter(
      (a) => a.debitPaise !== '0' || a.creditPaise !== '0',
    ).length;
    // Two accounts moved during the period (clearing up, payable up); the old
    // implementation would have reported 2 here instead of 5 entries.
    expect(accountsWithMovement).toBe(2);
    expect(report.provenance.ledgerEntries).toBe(5);
    expect(report.provenance.ledgerEntries).not.toBe(accountsWithMovement);
    // The count must come from the ledger entry table itself.
    expect(h.prisma.ledgerEntry.count).toHaveBeenCalledWith({
      where: { event: { occurredAt: { gte: expect.any(Date), lt: expect.any(Date) } } },
    });
  });

  it('exports a CSV whose totals match the report', async () => {
    const h = periodHarness({ debit: 100_000n, credit: 100_000n });
    const csv = await h.service.csv('2026-10');
    expect(csv).toContain('Account,Opening (paise),Debits (paise),Credits (paise),Closing (paise)');
    expect(csv).toContain('TOTAL,0,100000,100000,0');
  });
});

// ------------------------------------------------------------------- ops

describe('operator alerts (Phase 3.2)', () => {
  function alertHarness() {
    const rows: Array<Record<string, unknown>> = [];
    const prisma = {
      opsAlert: {
        findUnique: vi.fn(async ({ where }: { where: { dedupeKey: string } }) =>
          rows.find((r) => r.dedupeKey === where.dedupeKey) ?? null,
        ),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const row = { id: BigInt(rows.length + 1), publicId: `al_${rows.length + 1}`, status: 'OPEN', occurrences: 1, ...data };
          rows.push(row);
          return { publicId: row.publicId };
        }),
        update: vi.fn(async ({ where, data }: { where: { id: bigint }; data: Record<string, unknown> }) => {
          const row = rows.find((r) => r.id === where.id)!;
          for (const [k, v] of Object.entries(data)) {
            if (v && typeof v === 'object' && 'increment' in (v as object)) {
              row[k] = (row[k] as number) + (v as { increment: number }).increment;
            } else row[k] = v;
          }
          return row;
        }),
        findMany: vi.fn(async ({ where }: { where: { status?: string; code?: { startsWith: string } } }) =>
          rows.filter(
            (r) =>
              (!where.status || r.status === where.status) &&
              (!where.code || String(r.code).startsWith(where.code.startsWith)),
          ),
        ),
        updateMany: vi.fn(async ({ where, data }: { where: { id: { in: bigint[] } }; data: Record<string, unknown> }) => {
          let count = 0;
          for (const row of rows) {
            if (where.id.in.includes(row.id as bigint)) {
              Object.assign(row, data);
              count += 1;
            }
          }
          return { count };
        }),
      },
    };
    return { service: new OpsAlertService(prisma as unknown as PrismaService), rows };
  }

  it('raises once, then counts occurrences without re-paging', async () => {
    const h = alertHarness();
    const first = await h.service.raise({ code: 'INTEGRITY_UNBALANCED_EVENT', dedupeKey: 'k1', summary: 'bad' });
    const second = await h.service.raise({ code: 'INTEGRITY_UNBALANCED_EVENT', dedupeKey: 'k1', summary: 'bad again' });

    expect(first.notified).toBe(true);
    expect(second.notified).toBe(false);
    expect(h.rows[0]!.occurrences).toBe(2);
  });

  it('re-opens and re-notifies after a recovery', async () => {
    const h = alertHarness();
    await h.service.raise({ code: 'INTEGRITY_X', dedupeKey: 'k2', summary: 'bad' });
    h.rows[0]!.status = 'RESOLVED';
    const again = await h.service.raise({ code: 'INTEGRITY_X', dedupeKey: 'k2', summary: 'bad again' });
    expect(again.notified).toBe(true);
    expect(h.rows[0]!.status).toBe('OPEN');
  });

  it('resolves only its own prefix, never another subsystem’s alerts', async () => {
    const h = alertHarness();
    await h.service.raise({ code: 'INTEGRITY_A', dedupeKey: 'a', summary: 'x' });
    await h.service.raise({ code: 'PAYOUT_AMBIGUOUS', dedupeKey: 'b', summary: 'y' });

    const resolved = await h.service.resolveClear([], 'INTEGRITY_');
    expect(resolved).toBe(1);
    expect(h.rows.find((r) => r.code === 'PAYOUT_AMBIGUOUS')!.status).toBe('OPEN');
  });
});

describe('run lock (Phase 3.1)', () => {
  function lockHarness(existing?: { name: string; lockedAt: Date; holder: string | null }) {
    const rows = existing ? [{ ...existing }] : [];
    const prisma = {
      opsRunLock: {
        create: vi.fn(async ({ data }: { data: { name: string; lockedAt: Date; holder: string } }) => {
          if (rows.some((r) => r.name === data.name)) throw Object.assign(new Error('dup'), { code: 'P2002' });
          rows.push({ ...data });
          return data;
        }),
        findUnique: vi.fn(async ({ where }: { where: { name: string } }) => rows.find((r) => r.name === where.name) ?? null),
        deleteMany: vi.fn(async ({ where }: { where: { name: string; lockedAt?: Date } }) => {
          const before = rows.length;
          for (let i = rows.length - 1; i >= 0; i -= 1) {
            const row = rows[i]!;
            if (row.name === where.name && (!where.lockedAt || row.lockedAt.getTime() === where.lockedAt.getTime())) {
              rows.splice(i, 1);
            }
          }
          return { count: before - rows.length };
        }),
      },
    };
    return { service: new RunLockService(prisma as unknown as PrismaService), rows };
  }

  it('prevents a second concurrent run', async () => {
    const h = lockHarness();
    expect(await h.service.acquire('ledger_integrity', 'cron')).toBe(true);
    expect(await h.service.acquire('ledger_integrity', 'manual')).toBe(false);
  });

  it('reclaims a lock left by a crashed process', async () => {
    const h = lockHarness({
      name: 'ledger_integrity',
      lockedAt: new Date(Date.now() - 60 * 60_000),
      holder: 'dead',
    });
    expect(await h.service.acquire('ledger_integrity', 'cron')).toBe(true);
  });

  it('releases so the next scheduled run can proceed', async () => {
    const h = lockHarness();
    await h.service.acquire('ledger_integrity', 'cron');
    await h.service.release('ledger_integrity');
    expect(await h.service.acquire('ledger_integrity', 'cron')).toBe(true);
  });
});
