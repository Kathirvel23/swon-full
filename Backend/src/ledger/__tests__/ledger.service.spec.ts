import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  EVENT,
  collectionConfirmedLegs,
  eventKeys,
  manualSettlementLegs,
  payoutPaidLegs,
  payoutReversedLegs,
  refundSucceededLegs,
  settlementFeeLegs,
} from '../ledger-posting.js';
import { LedgerService, accountDelta, validateLegs, type LedgerTx } from '../ledger.service.js';

/**
 * Phase 2A — the ledger's own rules: balanced, positive, idempotent, append-only
 * by contract. No database is involved; the fake tx models the two tables.
 */
function fakeTx(existingKeys: string[] = []) {
  const events: Array<Record<string, unknown>> = existingKeys.map((key, i) => ({
    id: BigInt(i + 1),
    publicId: `le_existing_${i}`,
    eventKey: key,
  }));
  const entries: Array<Record<string, unknown>> = [];
  const tx = {
    ledgerEvent: {
      findUnique: vi.fn(async ({ where }: { where: { eventKey: string } }) =>
        (events.find((e) => e.eventKey === where.eventKey) as { id: bigint; publicId: string } | undefined) ?? null,
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const row = { id: BigInt(events.length + 1), publicId: `le_${events.length + 1}`, ...data };
        events.push(row);
        return { id: row.id as bigint, publicId: row.publicId as string };
      }),
    },
    ledgerEntry: {
      createMany: vi.fn(async ({ data }: { data: Array<Record<string, unknown>> }) => {
        entries.push(...data);
        return { count: data.length };
      }),
    },
  };
  return { tx: tx as unknown as LedgerTx, events, entries, raw: tx };
}

const service = (tx: ReturnType<typeof fakeTx>) =>
  new LedgerService({ $transaction: vi.fn(async (fn: (t: unknown) => unknown) => fn(tx.tx)) } as unknown as PrismaService);

describe('ledger validation', () => {
  it('accepts a balanced event and reports both totals', () => {
    const totals = validateLegs(collectionConfirmedLegs({ grossPaise: 100_000n, commissionPaise: 5_000n }));
    expect(totals.debitPaise).toBe(100_000n);
    expect(totals.creditPaise).toBe(100_000n);
  });

  it('rejects an unbalanced event', () => {
    expect(() =>
      validateLegs([
        { account: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 100_000n },
        { account: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 90_000n },
      ]),
    ).toThrowError(ApiError);
  });

  it('rejects zero, negative and fractional-style amounts', () => {
    for (const amount of [0n, -1n]) {
      expect(() =>
        validateLegs([
          { account: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: amount },
          { account: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: amount },
        ]),
      ).toThrowError(ApiError);
    }
    expect(() =>
      validateLegs([
        { account: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 1.5 as unknown as bigint },
        { account: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 1.5 as unknown as bigint },
      ]),
    ).toThrowError(ApiError);
  });

  it('rejects an account outside the chart', () => {
    expect(() =>
      validateLegs([
        { account: 'CASH' as never, direction: 'DEBIT', amountPaise: 10n },
        { account: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 10n },
      ]),
    ).toThrowError(ApiError);
  });

  it('requires at least two legs', () => {
    expect(() => validateLegs([{ account: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 10n }])).toThrowError(
      ApiError,
    );
  });
});

describe('ledger posting', () => {
  it('stores the event totals, the entry count and one row per leg', async () => {
    const h = fakeTx();
    const result = await service(h).post({
      eventKey: 'COLLECTION_CONFIRMED:txn_1',
      eventType: EVENT.COLLECTION_CONFIRMED,
      referenceType: 'PAYMENT',
      referencePublicId: 'txn_1',
      legs: collectionConfirmedLegs({ grossPaise: 100_000n, commissionPaise: 5_000n }),
    });

    expect(result.posted).toBe(true);
    expect(h.events[0]).toMatchObject({
      debitPaise: 100_000n,
      creditPaise: 100_000n,
      entryCount: 3,
      source: 'LIVE',
    });
    expect(h.entries).toHaveLength(3);
    expect(h.entries.map((e) => e.direction)).toEqual(['DEBIT', 'CREDIT', 'CREDIT']);
  });

  it('is idempotent: the same event key posts once', async () => {
    const h = fakeTx();
    const svc = service(h);
    const event = {
      eventKey: 'PAYOUT_PAID:pay_1',
      eventType: EVENT.PAYOUT_PAID,
      referenceType: 'PAYOUT' as const,
      referencePublicId: 'pay_1',
      legs: payoutPaidLegs({ netPaise: 95_000n }),
    };

    expect((await svc.post(event)).posted).toBe(true);
    const replay = await svc.post(event);
    expect(replay.posted).toBe(false);
    expect(replay.skipped).toBe('DUPLICATE');
    expect(h.events).toHaveLength(1);
    expect(h.entries).toHaveLength(2);
  });

  it('skips an event whose legs are all zero instead of posting a fake entry', async () => {
    const h = fakeTx();
    const result = await service(h).post({
      eventKey: 'MANUAL_SETTLEMENT:txn_zero',
      eventType: EVENT.MANUAL_SETTLEMENT,
      referenceType: 'PAYMENT',
      referencePublicId: 'txn_zero',
      legs: manualSettlementLegs({ commissionPaise: 0n }),
    });
    expect(result.posted).toBe(false);
    expect(result.skipped).toBe('ZERO_EVENT');
    expect(h.events).toHaveLength(0);
  });

  it('fails the transaction when the legs do not balance', async () => {
    const h = fakeTx();
    await expect(
      service(h).post({
        eventKey: 'BROKEN:1',
        eventType: EVENT.COLLECTION_CONFIRMED,
        referenceType: 'PAYMENT',
        referencePublicId: 'txn_1',
        legs: [
          { account: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 100n },
          { account: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 99n },
        ],
      }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(h.events).toHaveLength(0);
  });
});

describe('posting rules per event', () => {
  it('collection: clearing up, worker payable and revenue down', () => {
    const legs = collectionConfirmedLegs({ grossPaise: 100_000n, commissionPaise: 5_000n });
    expect(accountDelta(legs, 'PLATFORM_CLEARING')).toBe(100_000n);
    expect(accountDelta(legs, 'WORKER_PAYABLE')).toBe(-95_000n);
    expect(accountDelta(legs, 'PLATFORM_REVENUE')).toBe(-5_000n);
  });

  it('payout: payable settled from clearing', () => {
    const legs = payoutPaidLegs({ netPaise: 95_000n });
    expect(accountDelta(legs, 'WORKER_PAYABLE')).toBe(95_000n);
    expect(accountDelta(legs, 'PLATFORM_CLEARING')).toBe(-95_000n);
  });

  it('returned transfer reverses the payout exactly', () => {
    const paid = payoutPaidLegs({ netPaise: 95_000n });
    const reversed = payoutReversedLegs({ netPaise: 95_000n });
    for (const account of ['WORKER_PAYABLE', 'PLATFORM_CLEARING'] as const) {
      expect(accountDelta(paid, account) + accountDelta(reversed, account)).toBe(0n);
    }
  });

  it('refund unwinds the collection exactly', () => {
    const collection = collectionConfirmedLegs({ grossPaise: 100_000n, commissionPaise: 5_000n });
    const refund = refundSucceededLegs({ grossPaise: 100_000n, commissionPaise: 5_000n });
    for (const account of ['PLATFORM_CLEARING', 'WORKER_PAYABLE', 'PLATFORM_REVENUE'] as const) {
      expect(accountDelta(collection, account) + accountDelta(refund, account)).toBe(0n);
    }
  });

  it('manual settlement books only the commission receivable', () => {
    const legs = manualSettlementLegs({ commissionPaise: 5_000n });
    expect(accountDelta(legs, 'EMPLOYER_RECEIVABLE')).toBe(5_000n);
    expect(accountDelta(legs, 'PLATFORM_REVENUE')).toBe(-5_000n);
    expect(accountDelta(legs, 'PLATFORM_CLEARING')).toBe(0n);
  });

  it('settlement fees move clearing only by what the statement says', () => {
    const legs = settlementFeeLegs({ feePaise: 1_180n, taxPaise: 212n });
    expect(accountDelta(legs, 'GATEWAY_FEES')).toBe(1_180n);
    expect(accountDelta(legs, 'TAX_PAYABLE')).toBe(212n);
    expect(accountDelta(legs, 'PLATFORM_CLEARING')).toBe(-1_392n);
  });

  it('builds one stable key per event reference', () => {
    expect(eventKeys.collectionConfirmed('txn_1')).toBe('COLLECTION_CONFIRMED:txn_1');
    expect(eventKeys.payoutPaid('pay_1')).toBe('PAYOUT_PAID:pay_1');
    expect(eventKeys.refundSucceeded('txn_1')).toBe('REFUND_SUCCEEDED:txn_1');
    expect(eventKeys.settlementFees('ps_1')).toBe('SETTLEMENT_FEES_BOOKED:ps_1');
  });
});
