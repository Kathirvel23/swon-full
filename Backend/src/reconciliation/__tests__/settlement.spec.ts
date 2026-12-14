import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { LedgerService } from '../../ledger/ledger.service.js';
import { parseSettlementCsv } from '../settlement-import.js';
import { SettlementService } from '../settlement.service.js';

const HEADER =
  'settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency';

const csv = (...rows: string[]) => [HEADER, ...rows].join('\n');

describe('settlement CSV format', () => {
  it('parses a valid statement and totals it in paise', () => {
    const parsed = parseSettlementCsv(
      csv(
        'stl_1,2026-10-20,UTR123,pay_1,100000,1180,212,98608,INR',
        'stl_1,2026-10-20,UTR123,pay_2,50000,590,106,49304,INR',
      ),
    );
    expect(parsed.settlementId).toBe('stl_1');
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.totals.grossPaise).toBe(150_000n);
    expect(parsed.totals.feePaise).toBe(1_770n);
    expect(parsed.totals.taxPaise).toBe(318n);
    expect(parsed.totals.netPaise).toBe(147_912n);
  });

  it('rejects a decimal amount instead of rounding it', () => {
    expect(() => parseSettlementCsv(csv('stl_1,2026-10-20,,pay_1,1000.50,0,0,1000,INR'))).toThrowError(ApiError);
  });

  it('rejects a changed column set', () => {
    const withExtra = `settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency,notes\nstl_1,2026-10-20,,pay_1,1000,0,0,1000,INR,hello`;
    expect(() => parseSettlementCsv(withExtra)).toThrowError(ApiError);
  });

  it('rejects a file that mixes settlement ids', () => {
    expect(() =>
      parseSettlementCsv(
        csv('stl_1,2026-10-20,,pay_1,1000,0,0,1000,INR', 'stl_2,2026-10-20,,pay_2,1000,0,0,1000,INR'),
      ),
    ).toThrowError(ApiError);
  });

  it('rejects fees larger than the gross amount', () => {
    expect(() => parseSettlementCsv(csv('stl_1,2026-10-20,,pay_1,100,200,0,100,INR'))).toThrowError(ApiError);
  });

  it('flags a duplicate reference and an arithmetic mismatch without dropping the row', () => {
    const parsed = parseSettlementCsv(
      csv(
        'stl_1,2026-10-20,,pay_1,100000,1180,212,90000,INR',
        'stl_1,2026-10-20,,pay_1,100000,1180,212,98608,INR',
      ),
    );
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0]!.arithmeticNote).toContain('gross − fee − tax');
    expect(parsed.rows[1]!.duplicateInFile).toBe(true);
  });
});

// ---------------------------------------------------------------- service

function harness(input: {
  internal?: Array<Record<string, unknown>>;
  existingBatch?: Record<string, unknown> | null;
  sameSettlement?: Record<string, unknown> | null;
  item?: Record<string, unknown> | null;
}) {
  const createdItems: Array<Record<string, unknown>> = [];
  const batches: Array<Record<string, unknown>> = [];
  const audits: Array<Record<string, unknown>> = [];

  const prisma = {
    providerSettlement: {
      findUnique: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
        'provider_sourceFileHash' in where ? (input.existingBatch ?? null) : (input.sameSettlement ?? null),
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        // Mirrors the DB defaults the DTO reads back.
        batches.push({ id: 7n, publicId: 'ps_1', status: 'IMPORTED', importedAt: new Date(), ...data });
        return { id: 7n, publicId: 'ps_1' };
      }),
      findUniqueOrThrow: vi.fn(async () => batches[0]),
      findFirst: vi.fn(async () => null),
      aggregate: vi.fn(async () => ({
        _sum: { grossPaise: 0n, feePaise: 0n, taxPaise: 0n, netPaise: 0n },
        _count: 0,
      })),
    },
    providerSettlementItem: {
      createMany: vi.fn(async ({ data }: { data: Array<Record<string, unknown>> }) => {
        createdItems.push(...data);
        return { count: data.length };
      }),
      groupBy: vi.fn(async () => []),
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
      findUnique: vi.fn(async () => input.item ?? null),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        Object.assign(input.item ?? {}, data);
        return input.item;
      }),
    },
    paymentTransaction: {
      findFirst: vi.fn(async ({ where }: { where: { providerPaymentId: string } }) =>
        (input.internal ?? []).find((t) => t.providerPaymentId === where.providerPaymentId) ?? null,
      ),
      aggregate: vi.fn(async () => ({ _sum: { amountPaise: 0n, commissionPaise: 0n }, _count: 0 })),
      count: vi.fn(async () => 0),
    },
    payout: { aggregate: vi.fn(async () => ({ _sum: { amountPaise: 0n }, _count: 0 })) },
    paymentRefund: { aggregate: vi.fn(async () => ({ _sum: { amountPaise: 0n }, _count: 0 })) },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        audits.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma)),
  };

  const ledger = { postInTransaction: vi.fn(async () => ({ posted: true })), post: vi.fn() };
  const service = new SettlementService(
    prisma as unknown as PrismaService,
    ledger as unknown as LedgerService,
  );
  return { service, prisma, ledger, createdItems, batches, audits };
}

describe('settlement import', () => {
  it('matches by provider payment id and reports mismatches without changing anything', async () => {
    const h = harness({
      internal: [
        { id: 1n, publicId: 'txn_ok', amountPaise: 100_000n, gatewayFeePaise: 0n, status: 'PAID', providerPaymentId: 'pay_ok' },
        { id: 2n, publicId: 'txn_diff', amountPaise: 90_000n, gatewayFeePaise: 0n, status: 'PAID', providerPaymentId: 'pay_diff' },
      ],
    });

    const result = await h.service.importSettlement({
      provider: 'mock',
      csv: csv(
        'stl_1,2026-10-20,UTR1,pay_ok,100000,0,0,100000,INR',
        'stl_1,2026-10-20,UTR1,pay_diff,99000,0,0,99000,INR',
        'stl_1,2026-10-20,UTR1,pay_missing,5000,0,0,5000,INR',
      ),
      actorAccountId: 9n,
    });

    expect(result.duplicate).toBe(false);
    const byRef = new Map(h.createdItems.map((i) => [i.providerTransactionId, i]));
    expect(byRef.get('pay_ok')?.status).toBe('MATCHED');
    expect(byRef.get('pay_diff')?.status).toBe('AMOUNT_MISMATCH');
    expect(byRef.get('pay_missing')?.status).toBe('UNMATCHED_INTERNAL');
    // The internal amount is untouched — the import only reports.
    expect((h.prisma.paymentTransaction as unknown as { update?: unknown }).update).toBeUndefined();
  });

  it('marks repeated references inside one file instead of silently deduping them', async () => {
    const h = harness({ internal: [] });
    await h.service.importSettlement({
      provider: 'mock',
      csv: csv('stl_1,2026-10-20,,pay_1,1000,0,0,1000,INR', 'stl_1,2026-10-20,,pay_1,1000,0,0,1000,INR'),
      actorAccountId: 9n,
    });
    expect(h.createdItems.map((i) => i.status)).toEqual(['UNMATCHED_INTERNAL', 'DUPLICATE_REFERENCE']);
  });

  it('re-importing the same file changes nothing', async () => {
    const h = harness({
      existingBatch: {
        publicId: 'ps_existing',
        provider: 'mock',
        providerSettlementId: 'stl_1',
        settlementDate: new Date('2026-10-20'),
        utr: null,
        currency: 'INR',
        grossPaise: 1000n,
        feePaise: 0n,
        taxPaise: 0n,
        netPaise: 1000n,
        itemCount: 1,
        status: 'IMPORTED',
        importedAt: new Date(),
      },
    });
    const result = await h.service.importSettlement({
      provider: 'mock',
      csv: csv('stl_1,2026-10-20,,pay_1,1000,0,0,1000,INR'),
      actorAccountId: 9n,
    });
    expect(result.duplicate).toBe(true);
    expect(h.prisma.providerSettlement.create).not.toHaveBeenCalled();
    expect(h.createdItems).toHaveLength(0);
  });

  it('books provider fees only when the statement carries them', async () => {
    const withFees = harness({ internal: [] });
    await withFees.service.importSettlement({
      provider: 'mock',
      csv: csv('stl_1,2026-10-20,,pay_1,100000,1180,212,98608,INR'),
      actorAccountId: 9n,
    });
    expect(withFees.ledger.postInTransaction).toHaveBeenCalledTimes(1);

    const withoutFees = harness({ internal: [] });
    await withoutFees.service.importSettlement({
      provider: 'mock',
      csv: csv('stl_1,2026-10-20,,pay_1,100000,0,0,100000,INR'),
      actorAccountId: 9n,
    });
    expect(withoutFees.ledger.postInTransaction).not.toHaveBeenCalled();
  });
});

describe('settlement resolution', () => {
  const item = {
    id: 5n,
    publicId: 'psi_1',
    status: 'AMOUNT_MISMATCH',
    resolvedStatus: null,
  };

  it('requires a reason and writes an audit event', async () => {
    const h = harness({ item: { ...item } });
    await expect(
      h.service.resolve(1n, 'psi_1', { resolution: 'ACCEPTED', note: '' }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(h.audits).toHaveLength(0);

    const result = await h.service.resolve(1n, 'psi_1', {
      resolution: 'ACCEPTED',
      note: 'Provider fee differs by ₹2, accepted after review',
    });
    expect(result.resolution).toBe('ACCEPTED');
    expect(h.audits[0]).toMatchObject({ action: 'RECONCILIATION_RESOLVED', entityPublicId: 'psi_1' });
  });

  it('rejects an unknown resolution value', async () => {
    const h = harness({ item: { ...item } });
    await expect(
      h.service.resolve(1n, 'psi_1', { resolution: 'WRITE_OFF', note: 'just fix it' }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('does not need to resolve an item that matched cleanly', async () => {
    const h = harness({ item: { ...item, status: 'MATCHED' } });
    await expect(
      h.service.resolve(1n, 'psi_1', { resolution: 'ACCEPTED', note: 'nothing wrong' }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
