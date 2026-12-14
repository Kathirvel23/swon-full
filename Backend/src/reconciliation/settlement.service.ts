import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EVENT, eventKeys, settlementFeeLegs } from '../ledger/ledger-posting.js';
import { LedgerService } from '../ledger/ledger.service.js';
import { parseSettlementCsv } from './settlement-import.js';

const ITEM_STATUS = {
  MATCHED: 'MATCHED',
  UNMATCHED_INTERNAL: 'UNMATCHED_INTERNAL',
  AMOUNT_MISMATCH: 'AMOUNT_MISMATCH',
  FEE_MISMATCH: 'FEE_MISMATCH',
  DUPLICATE_REFERENCE: 'DUPLICATE_REFERENCE',
  NEEDS_REVIEW: 'NEEDS_REVIEW',
} as const;

/**
 * Settlement reconciliation.
 *
 * Two rules shape the whole service:
 *  1. Imported data never writes to SWON's financial amounts. A mismatch is a
 *     finding for a human, not a correction.
 *  2. Nothing here can transfer or refund money — it only reads and records.
 */
@Injectable()
export class SettlementService {
  private readonly logger = new Logger('Settlement');

  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
  ) {}

  // ------------------------------------------------------------------ import

  async importSettlement(input: {
    provider: string;
    csv: string;
    fileName?: string;
    actorAccountId: bigint;
  }) {
    const provider = input.provider.trim().toLowerCase();
    if (!/^[a-z][a-z0-9_-]{1,29}$/.test(provider)) {
      throw new ApiError('VALIDATION_FAILED', 'provider must be a lowercase identifier');
    }
    const parsed = parseSettlementCsv(input.csv);
    const sourceFileHash = createHash('sha256').update(input.csv).digest('hex');

    const existing = await this.prisma.providerSettlement.findUnique({
      where: { provider_sourceFileHash: { provider, sourceFileHash } },
      include: { items: false },
    });
    if (existing) {
      return {
        duplicate: true as const,
        batch: this.batchDto(existing),
        message: 'This statement was already imported — nothing changed',
      };
    }

    const sameSettlement = await this.prisma.providerSettlement.findUnique({
      where: { provider_providerSettlementId: { provider, providerSettlementId: parsed.settlementId } },
    });
    if (sameSettlement) {
      return {
        duplicate: true as const,
        batch: this.batchDto(sameSettlement),
        message: 'This settlement id was already imported with a different file — review it instead of re-importing',
      };
    }

    let created: { publicId: string; itemCount: number; counts: Record<string, number> };
    try {
      created = await this.prisma.$transaction(async (tx) => {
        const batch = await tx.providerSettlement.create({
          data: {
            provider,
            providerSettlementId: parsed.settlementId,
            settlementDate: parsed.settlementDate,
            utr: parsed.utr,
            currency: parsed.currency,
            grossPaise: parsed.totals.grossPaise,
            feePaise: parsed.totals.feePaise,
            taxPaise: parsed.totals.taxPaise,
            netPaise: parsed.totals.netPaise,
            itemCount: parsed.rows.length,
            sourceFileHash,
            sourceFileName: input.fileName?.slice(0, 160) ?? null,
            importedByAccountId: input.actorAccountId,
          },
          select: { id: true, publicId: true },
        });

        // Provider fees are authoritative only when the statement says so; a
        // statement without fees books nothing rather than inventing zeros.
        if (parsed.totals.feePaise > 0n || parsed.totals.taxPaise > 0n) {
          await this.ledger.postInTransaction(tx as never, {
            eventKey: eventKeys.settlementFees(batch.publicId),
            eventType: EVENT.SETTLEMENT_FEES,
            referenceType: 'SETTLEMENT',
            referencePublicId: batch.publicId,
            occurredAt: parsed.settlementDate,
            currency: parsed.currency,
            metadata: { provider, providerSettlementId: parsed.settlementId },
            legs: settlementFeeLegs({
              feePaise: parsed.totals.feePaise,
              taxPaise: parsed.totals.taxPaise,
            }),
          });
        }

        const rows: Array<Record<string, unknown>> = [];
        for (const row of parsed.rows) {
          const internal = await tx.paymentTransaction.findFirst({
            where: { providerPaymentId: row.providerTransactionId, kind: 'COLLECTION' },
            select: {
              id: true,
              publicId: true,
              amountPaise: true,
              gatewayFeePaise: true,
              status: true,
            },
          });

          let status: string = ITEM_STATUS.NEEDS_REVIEW;
          let note: string | null = row.arithmeticNote;

          if (row.duplicateInFile) {
            status = ITEM_STATUS.DUPLICATE_REFERENCE;
            note = 'This reference appears more than once in the statement';
          } else if (!internal) {
            status = ITEM_STATUS.UNMATCHED_INTERNAL;
            note = 'No SWON collection with this provider payment id';
          } else if (internal.amountPaise !== row.grossPaise) {
            status = ITEM_STATUS.AMOUNT_MISMATCH;
            note = `SWON ${internal.amountPaise} vs statement ${row.grossPaise}`;
          } else if (internal.gatewayFeePaise > 0n && internal.gatewayFeePaise !== row.feePaise) {
            status = ITEM_STATUS.FEE_MISMATCH;
            note = `SWON fee ${internal.gatewayFeePaise} vs statement ${row.feePaise}`;
          } else if (row.arithmeticNote) {
            status = ITEM_STATUS.NEEDS_REVIEW;
          } else {
            status = ITEM_STATUS.MATCHED;
          }

          rows.push({
            batchId: batch.id,
            providerTransactionId: row.providerTransactionId,
            grossPaise: row.grossPaise,
            feePaise: row.feePaise,
            taxPaise: row.taxPaise,
            netPaise: row.netPaise,
            currency: parsed.currency,
            utr: row.utr ?? parsed.utr,
            status,
            matchedTransactionId: internal?.id ?? null,
            matchedPublicId: internal?.publicId ?? null,
            discrepancyNote: note?.slice(0, 255) ?? null,
          });
        }

        await tx.providerSettlementItem.createMany({ data: rows as never });

        const counts = rows.reduce<Record<string, number>>((acc, row) => {
          const key = String(row.status);
          acc[key] = (acc[key] ?? 0) + 1;
          return acc;
        }, {});

        return { publicId: batch.publicId, itemCount: rows.length, counts };
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        throw new ApiError('STATE_INVALID', 'This settlement is already being imported');
      }
      throw e;
    }

    this.logger.log(
      `imported ${provider} settlement ${parsed.settlementId}: ${parsed.rows.length} rows, ${created.itemCount} items`,
    );

    const batch = await this.prisma.providerSettlement.findUniqueOrThrow({
      where: { publicId: created.publicId },
    });
    return { duplicate: false as const, batch: this.batchDto(batch), counts: created.counts };
  }

  // ------------------------------------------------------------- reconciliation

  async summary(input: { from?: Date; to?: Date } = {}) {
    const paidAt = {
      ...(input.from ? { gte: input.from } : {}),
      ...(input.to ? { lte: input.to } : {}),
    };
    const hasRange = Object.keys(paidAt).length > 0;
    const dateRange = {
      ...(input.from ? { gte: input.from } : {}),
      ...(input.to ? { lte: input.to } : {}),
    };

    const [internal, payouts, refunds, settlements, items, lastImport] = await Promise.all([
      this.prisma.paymentTransaction.aggregate({
        where: { kind: 'COLLECTION', status: { in: ['PAID', 'REFUNDED'] }, ...(hasRange ? { paidAt } : {}) },
        _sum: { amountPaise: true, commissionPaise: true },
        _count: true,
      }),
      this.prisma.payout.aggregate({
        where: { status: 'PAID', ...(hasRange ? { paidAt } : {}) },
        _sum: { amountPaise: true },
        _count: true,
      }),
      this.prisma.paymentRefund.aggregate({
        where: { status: 'SUCCEEDED', ...(hasRange ? { processedAt: dateRange } : {}) },
        _sum: { amountPaise: true },
        _count: true,
      }),
      this.prisma.providerSettlement.aggregate({
        where: hasRange ? { settlementDate: dateRange } : {},
        _sum: { grossPaise: true, feePaise: true, taxPaise: true, netPaise: true },
        _count: true,
      }),
      this.prisma.providerSettlementItem.groupBy({
        by: ['status'],
        where: hasRange ? { batch: { settlementDate: dateRange } } : {},
        _count: { _all: true },
      }),
      this.prisma.providerSettlement.findFirst({ orderBy: { importedAt: 'desc' } }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of items) statusCounts[row.status] = row._count._all;

    // Internal collections the provider never told us about.
    const itemRefs = await this.prisma.providerSettlementItem.findMany({
      where: hasRange ? { batch: { settlementDate: dateRange } } : {},
      select: { providerTransactionId: true },
      take: 5000,
    });
    const refs = itemRefs.map((i) => i.providerTransactionId);
    const unmatchedInternal = await this.prisma.paymentTransaction.count({
      where: {
        kind: 'COLLECTION',
        status: { in: ['PAID', 'REFUNDED'] },
        ...(hasRange ? { paidAt } : {}),
        ...(refs.length > 0 ? { providerPaymentId: { notIn: refs } } : {}),
      },
    });

    return {
      range: {
        from: input.from?.toISOString() ?? null,
        to: input.to?.toISOString() ?? null,
      },
      internal: {
        collections: internal._count,
        grossPaise: (internal._sum.amountPaise ?? 0n).toString(),
        commissionPaise: (internal._sum.commissionPaise ?? 0n).toString(),
        payouts: payouts._count,
        payoutsPaise: (payouts._sum.amountPaise ?? 0n).toString(),
        refunds: refunds._count,
        refundsPaise: (refunds._sum.amountPaise ?? 0n).toString(),
      },
      provider: {
        batches: settlements._count,
        grossPaise: (settlements._sum.grossPaise ?? 0n).toString(),
        feePaise: (settlements._sum.feePaise ?? 0n).toString(),
        taxPaise: (settlements._sum.taxPaise ?? 0n).toString(),
        netPaise: (settlements._sum.netPaise ?? 0n).toString(),
      },
      items: {
        total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        byStatus: statusCounts,
        matched: statusCounts.MATCHED ?? 0,
        exceptions:
          (statusCounts.AMOUNT_MISMATCH ?? 0) +
          (statusCounts.FEE_MISMATCH ?? 0) +
          (statusCounts.DUPLICATE_REFERENCE ?? 0) +
          (statusCounts.NEEDS_REVIEW ?? 0),
        unmatchedProvider: statusCounts.UNMATCHED_INTERNAL ?? 0,
        unresolved: await this.prisma.providerSettlementItem.count({
          where: {
            resolvedStatus: null,
            status: { not: 'MATCHED' },
            ...(hasRange ? { batch: { settlementDate: dateRange } } : {}),
          },
        }),
      },
      unmatchedInternal,
      lastImport: lastImport ? this.batchDto(lastImport) : null,
    };
  }

  // -------------------------------------------------------------------- reads

  async listItems(filter: { status?: string; batchPublicId?: string; limit?: number; offset?: number }) {
    const take = Math.min(Math.max(filter.limit ?? 25, 1), 100);
    const skip = Math.max(filter.offset ?? 0, 0);
    const where: Record<string, unknown> = {};
    if (filter.status) where.status = filter.status;
    if (filter.batchPublicId) where.batch = { publicId: filter.batchPublicId };

    const [rows, total] = await Promise.all([
      this.prisma.providerSettlementItem.findMany({
        where: where as never,
        orderBy: { id: 'desc' },
        take,
        skip,
        include: { batch: { select: { publicId: true, provider: true, settlementDate: true } } },
      }),
      this.prisma.providerSettlementItem.count({ where: where as never }),
    ]);

    return {
      data: rows.map((row) => ({
        publicId: row.publicId,
        status: row.status,
        providerTransactionId: row.providerTransactionId,
        grossPaise: row.grossPaise.toString(),
        feePaise: row.feePaise.toString(),
        taxPaise: row.taxPaise.toString(),
        netPaise: row.netPaise.toString(),
        currency: row.currency,
        matchedPublicId: row.matchedPublicId,
        discrepancyNote: row.discrepancyNote,
        resolvedStatus: row.resolvedStatus,
        resolvedAt: row.resolvedAt?.toISOString() ?? null,
        batch: {
          publicId: row.batch.publicId,
          provider: row.batch.provider,
          settlementDate: row.batch.settlementDate.toISOString().slice(0, 10),
        },
      })),
      meta: { total, limit: take, offset: skip },
    };
  }

  async getItem(publicId: string) {
    const item = await this.prisma.providerSettlementItem.findUnique({
      where: { publicId },
      include: { batch: true },
    });
    if (!item) throw new ApiError('NOT_FOUND', 'Settlement item not found');

    const internal = item.matchedTransactionId
      ? await this.prisma.paymentTransaction.findUnique({
          where: { id: item.matchedTransactionId },
          select: {
            publicId: true,
            status: true,
            kind: true,
            amountPaise: true,
            commissionPaise: true,
            gatewayFeePaise: true,
            taxPaise: true,
            providerPaymentId: true,
            reference: true,
            paidAt: true,
            job: { select: { publicId: true, title: true } },
          },
        })
      : null;

    return {
      provider: {
        publicId: item.publicId,
        status: item.status,
        providerTransactionId: item.providerTransactionId,
        grossPaise: item.grossPaise.toString(),
        feePaise: item.feePaise.toString(),
        taxPaise: item.taxPaise.toString(),
        netPaise: item.netPaise.toString(),
        currency: item.currency,
        utr: item.utr,
        discrepancyNote: item.discrepancyNote,
        resolution: item.resolvedStatus
          ? { status: item.resolvedStatus, note: item.resolutionNote, at: item.resolvedAt?.toISOString() ?? null }
          : null,
      },
      batch: this.batchDto(item.batch),
      internal: internal
        ? {
            publicId: internal.publicId,
            status: internal.status,
            kind: internal.kind,
            amountPaise: internal.amountPaise.toString(),
            commissionPaise: internal.commissionPaise.toString(),
            gatewayFeePaise: internal.gatewayFeePaise.toString(),
            taxPaise: internal.taxPaise.toString(),
            providerPaymentId: internal.providerPaymentId,
            reference: internal.reference,
            paidAt: internal.paidAt?.toISOString() ?? null,
            job: internal.job ? { publicId: internal.job.publicId, title: internal.job.title } : null,
          }
        : null,
    };
  }

  /**
   * Record a reviewed decision. This never changes a financial amount and never
   * touches the provider's data — it only says "a human looked at this".
   */
  async resolve(
    actorAccountId: bigint,
    itemPublicId: string,
    input: { resolution: string; note: string },
  ) {
    const resolution = (input.resolution ?? '').toUpperCase();
    if (resolution !== 'ACCEPTED' && resolution !== 'ESCALATED') {
      throw new ApiError('VALIDATION_FAILED', 'resolution must be ACCEPTED or ESCALATED');
    }
    const note = (input.note ?? '').trim();
    if (note.length < 5) throw new ApiError('VALIDATION_FAILED', 'A resolution note is required');

    const item = await this.prisma.providerSettlementItem.findUnique({ where: { publicId: itemPublicId } });
    if (!item) throw new ApiError('NOT_FOUND', 'Settlement item not found');
    if (item.status === ITEM_STATUS.MATCHED) {
      throw new ApiError('STATE_INVALID', 'A matched item needs no resolution');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.providerSettlementItem.update({
        where: { id: item.id },
        data: {
          resolvedStatus: resolution,
          resolutionNote: note.slice(0, 500),
          resolvedByAccountId: actorAccountId,
          resolvedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          actorAccountId,
          actorRole: 'ADMIN',
          action: 'RECONCILIATION_RESOLVED',
          entityType: 'SETTLEMENT_ITEM',
          entityPublicId: itemPublicId,
          beforeJson: { status: item.status, resolvedStatus: item.resolvedStatus } as never,
          afterJson: { resolution, note: note.slice(0, 500) } as never,
        },
      });
    });

    return { publicId: itemPublicId, status: item.status, resolution, note };
  }

  // ------------------------------------------------------------------ helpers

  private batchDto(batch: {
    publicId: string;
    provider: string;
    providerSettlementId: string;
    settlementDate: Date;
    utr: string | null;
    currency: string;
    grossPaise: bigint;
    feePaise: bigint;
    taxPaise: bigint;
    netPaise: bigint;
    itemCount: number;
    status: string;
    importedAt: Date;
  }) {
    return {
      publicId: batch.publicId,
      provider: batch.provider,
      providerSettlementId: batch.providerSettlementId,
      settlementDate: batch.settlementDate.toISOString().slice(0, 10),
      utr: batch.utr,
      currency: batch.currency,
      grossPaise: batch.grossPaise.toString(),
      feePaise: batch.feePaise.toString(),
      taxPaise: batch.taxPaise.toString(),
      netPaise: batch.netPaise.toString(),
      itemCount: batch.itemCount,
      status: batch.status,
      importedAt: batch.importedAt.toISOString(),
    };
  }
}
