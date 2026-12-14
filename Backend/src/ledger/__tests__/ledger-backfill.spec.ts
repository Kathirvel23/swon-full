import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../../prisma/prisma.service.js';
import { LedgerBackfillService } from '../ledger-backfill.service.js';
import type { LedgerService } from '../ledger.service.js';

/**
 * Phase 2A §3.4 — historical backfill: idempotent, additive, honest about what it
 * cannot map, and marked so migrated rows stay distinguishable from live postings.
 */
function harness(input: {
  collections?: Array<Record<string, unknown>>;
  manual?: Array<Record<string, unknown>>;
  payouts?: Array<Record<string, unknown>>;
  refunds?: Array<Record<string, unknown>>;
  alreadyPosted?: string[];
}) {
  const posted: Array<Record<string, unknown>> = [];
  const prisma = {
    paymentTransaction: {
      findMany: vi.fn(async ({ where }: { where: { kind: string } }) =>
        where.kind === 'COLLECTION' ? (input.collections ?? []) : (input.manual ?? []),
      ),
    },
    payout: { findMany: vi.fn(async () => input.payouts ?? []) },
    paymentRefund: { findMany: vi.fn(async () => input.refunds ?? []) },
  };
  const ledger = {
    post: vi.fn(async (event: Record<string, unknown>) => {
      const key = String(event.eventKey);
      if ((input.alreadyPosted ?? []).includes(key)) return { posted: false, skipped: 'DUPLICATE' };
      posted.push(event);
      return { posted: true, eventPublicId: `le_${posted.length}` };
    }),
  };
  return {
    service: new LedgerBackfillService(prisma as unknown as PrismaService, ledger as unknown as LedgerService),
    posted,
    ledger,
  };
}

const collection = {
  publicId: 'txn_1',
  amountPaise: 100_000n,
  commissionPaise: 5_000n,
  currency: 'INR',
  paidAt: new Date('2026-10-01T10:00:00Z'),
  createdAt: new Date('2026-10-01T09:00:00Z'),
};

describe('historical ledger backfill', () => {
  it('posts a collection with its real totals and marks it BACKFILL', async () => {
    const h = harness({ collections: [collection] });
    const report = await h.service.backfill({});

    expect(report.posted).toBe(1);
    expect(h.posted[0]).toMatchObject({
      eventKey: 'COLLECTION_CONFIRMED:txn_1',
      referenceType: 'PAYMENT',
      referencePublicId: 'txn_1',
      source: 'BACKFILL',
    });
    const legs = h.posted[0]!.legs as Array<{ account: string; amountPaise: bigint }>;
    expect(legs.find((l) => l.account === 'PLATFORM_CLEARING')?.amountPaise).toBe(100_000n);
  });

  it('is idempotent — a second run reports duplicates instead of posting twice', async () => {
    const h = harness({
      collections: [collection],
      alreadyPosted: ['COLLECTION_CONFIRMED:txn_1'],
    });
    const report = await h.service.backfill({});
    expect(report.posted).toBe(0);
    expect(report.alreadyPresent).toBe(1);
    expect(h.ledger.post).toHaveBeenCalledTimes(1);
  });

  it('does not post in dry-run mode but still reports what it would do', async () => {
    const h = harness({ collections: [collection], payouts: [{ publicId: 'pay_1', amountPaise: 95_000n, paidAt: new Date(), createdAt: new Date() }] });
    const report = await h.service.backfill({ dryRun: true });
    expect(report.wouldPost).toBe(2);
    expect(report.posted).toBe(0);
    expect(h.ledger.post).not.toHaveBeenCalled();
  });

  it('reports a zero-commission manual settlement as unmappable instead of inventing a posting', async () => {
    const h = harness({
      manual: [
        { publicId: 'txn_manual_0', commissionPaise: 0n, currency: 'INR', paidAt: new Date(), createdAt: new Date() },
      ],
    });
    const report = await h.service.backfill({});
    expect(report.posted).toBe(0);
    expect(report.unmappable).toEqual([
      { type: 'MANUAL_SETTLEMENT', publicId: 'txn_manual_0', reason: expect.stringContaining('zero commission') },
    ]);
  });

  it('posts the commission receivable for a manual settlement that did earn commission', async () => {
    const h = harness({
      manual: [
        { publicId: 'txn_manual_1', commissionPaise: 5_000n, currency: 'INR', paidAt: new Date(), createdAt: new Date() },
      ],
    });
    await h.service.backfill({});
    expect(h.posted[0]).toMatchObject({ eventKey: 'MANUAL_SETTLEMENT:txn_manual_1' });
    const legs = h.posted[0]!.legs as Array<{ account: string; direction: string }>;
    expect(legs.map((l) => `${l.direction}:${l.account}`)).toEqual([
      'DEBIT:EMPLOYER_RECEIVABLE',
      'CREDIT:PLATFORM_REVENUE',
    ]);
  });

  it('reports a historical record with an invalid amount instead of forcing it through', async () => {
    const h = harness({
      payouts: [{ publicId: 'pay_bad', amountPaise: 0n, paidAt: new Date(), createdAt: new Date() }],
    });
    const report = await h.service.backfill({});
    expect(report.posted).toBe(0);
    expect(report.unmappable[0]).toMatchObject({ type: 'PAYOUT', publicId: 'pay_bad' });
  });

  it('posts a refund against the collection it reverses', async () => {
    const h = harness({
      refunds: [
        {
          amountPaise: 100_000n,
          processedAt: new Date('2026-10-02T10:00:00Z'),
          createdAt: new Date('2026-10-02T09:00:00Z'),
          transaction: { publicId: 'txn_1', amountPaise: 100_000n, commissionPaise: 5_000n, currency: 'INR' },
        },
      ],
    });
    await h.service.backfill({});
    expect(h.posted[0]).toMatchObject({
      eventKey: 'REFUND_SUCCEEDED:txn_1',
      referencePublicId: 'txn_1',
    });
  });
});
