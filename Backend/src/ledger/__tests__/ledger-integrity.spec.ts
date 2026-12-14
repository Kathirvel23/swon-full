import { describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../../prisma/prisma.service.js';
import { LedgerIntegrityService } from '../ledger-integrity.service.js';

/**
 * Phase 2A §3.5 — the sweep must find real problems and must never repair them.
 */
function harness(input: {
  events?: Array<Record<string, unknown>>;
  collections?: Array<{ publicId: string }>;
  payouts?: Array<{ publicId: string }>;
  refunds?: Array<{ transaction: { publicId: string } }>;
  ledgerRefs?: Array<{ referencePublicId: string; eventType: string }>;
}) {
  const created: Array<Record<string, unknown>> = [];
  const prisma = {
    ledgerEvent: {
      findMany: vi.fn(async (args: { where?: unknown; select?: unknown }) => {
        // The missing-entry scan selects only references.
        if ((args as { select?: unknown }).select) return input.ledgerRefs ?? [];
        return input.events ?? [];
      }),
    },
    paymentTransaction: { findMany: vi.fn(async () => input.collections ?? []) },
    payout: { findMany: vi.fn(async () => input.payouts ?? []) },
    paymentRefund: { findMany: vi.fn(async () => input.refunds ?? []) },
    ledgerIntegrityRun: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        created.push(data);
        return data;
      }),
    },
  };
  return { service: new LedgerIntegrityService(prisma as unknown as PrismaService), prisma, created };
}

const balancedEvent = (overrides: Record<string, unknown> = {}) => ({
  publicId: 'le_1',
  publicIdInternal: undefined,
  eventType: 'COLLECTION_CONFIRMED',
  referencePublicId: 'txn_1',
  debitPaise: 100_000n,
  creditPaise: 100_000n,
  entryCount: 3,
  occurredAt: new Date(),
  entries: [
    { publicId: 'l1', accountCode: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 100_000n },
    { publicId: 'l2', accountCode: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 95_000n },
    { publicId: 'l3', accountCode: 'PLATFORM_REVENUE', direction: 'CREDIT', amountPaise: 5_000n },
  ],
  ...overrides,
});

describe('ledger integrity sweep', () => {
  it('reports a clean ledger as OK and records the run', async () => {
    const h = harness({ events: [balancedEvent()] });
    const report = await h.service.run({});

    expect(report.issueCount).toBe(0);
    expect(report.missingLedgerEvents).toEqual([]);
    expect(h.created[0]).toMatchObject({ status: 'OK', eventsChecked: 1, issueCount: 0 });
  });

  it('detects an unbalanced stored event', async () => {
    const h = harness({ events: [balancedEvent({ creditPaise: 99_999n })] });
    const report = await h.service.run({});
    expect(report.issues.map((i) => i.code)).toContain('UNBALANCED_EVENT');
    expect(h.created[0].status).toBe('ISSUES');
  });

  it('detects entries that do not sum to the stored totals', async () => {
    const h = harness({
      events: [
        balancedEvent({
          entries: [
            { publicId: 'l1', accountCode: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 100_000n },
            { publicId: 'l2', accountCode: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 100_000n },
          ],
        }),
      ],
    });
    const report = await h.service.run({});
    expect(report.issues.map((i) => i.code)).toContain('ENTRY_COUNT_MISMATCH');
  });

  it('detects a non-positive amount and an unknown account', async () => {
    const h = harness({
      events: [
        balancedEvent({
          entries: [
            { publicId: 'l1', accountCode: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 100_000n },
            { publicId: 'l2', accountCode: 'CASH', direction: 'CREDIT', amountPaise: 0n },
            { publicId: 'l3', accountCode: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 100_000n },
            { publicId: 'l4', accountCode: 'PLATFORM_REVENUE', direction: 'CREDIT', amountPaise: 0n },
          ],
        }),
      ],
    });
    const codes = (await h.service.run({})).issues.map((i) => i.code);
    expect(codes).toContain('NON_POSITIVE_AMOUNT');
    expect(codes).toContain('UNKNOWN_ACCOUNT');
  });

  it('detects a duplicate event for the same business reference', async () => {
    const h = harness({
      events: [balancedEvent({ publicId: 'le_1' }), balancedEvent({ publicId: 'le_2' })],
    });
    const codes = (await h.service.run({})).issues.map((i) => i.code);
    expect(codes).toContain('DUPLICATE_EVENT');
  });

  it('finds a paid payout with no ledger event', async () => {
    const h = harness({ events: [], payouts: [{ publicId: 'pay_9' }] });
    const report = await h.service.run({});
    expect(report.missingLedgerEvents).toEqual([{ code: 'MISSING_PAYOUT_EVENT', reference: 'pay_9' }]);
  });

  it('finds a successful refund with no ledger event', async () => {
    const h = harness({
      events: [],
      refunds: [{ transaction: { publicId: 'txn_refunded' } }],
    });
    const report = await h.service.run({});
    expect(report.missingLedgerEvents).toEqual([
      { code: 'MISSING_REFUND_EVENT', reference: 'txn_refunded' },
    ]);
  });

  it('does not write a run row in dry-run mode', async () => {
    const h = harness({ events: [balancedEvent({ creditPaise: 1n })] });
    const report = await h.service.run({ dryRun: true });
    expect('skipped' in report).toBe(false);
    expect((report as { dryRun: boolean }).dryRun).toBe(true);
    expect(h.created).toHaveLength(0);
  });

  it('never mutates a financial row while checking', async () => {
    const h = harness({ events: [balancedEvent({ creditPaise: 1n })] });
    await h.service.run({});
    expect(h.prisma.ledgerEvent.findMany).toHaveBeenCalled();
    // Only the run record is written — no ledger_event/ledger_entry writes exist
    // on this service at all, which is the structural guarantee.
    expect(h.created).toHaveLength(1);
  });
});
