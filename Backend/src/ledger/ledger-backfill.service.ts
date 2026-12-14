import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import {
  EVENT,
  collectionConfirmedLegs,
  eventKeys,
  manualSettlementLegs,
  payoutPaidLegs,
  refundSucceededLegs,
} from './ledger-posting.js';
import { LedgerService } from './ledger.service.js';

/**
 * Historical backfill — Phase 2 §3.4.
 *
 * Rules:
 *  - idempotent: each event carries its normal key, so re-running posts nothing
 *    the second time;
 *  - additive: no existing financial row is touched;
 *  - honest: rows the ledger cannot express are reported, not guessed. A record
 *    that cannot be mapped is left out of the ledger, never posted with an
 *    invented amount;
 *  - marked: everything posted here carries `source = BACKFILL`, so historical
 *    rows are distinguishable from live postings forever.
 *
 * Ledger completeness can be asserted only when a run reports zero unmappable
 * records AND the integrity sweep reports zero missing events.
 */
@Injectable()
export class LedgerBackfillService {
  private readonly logger = new Logger('LedgerBackfill');

  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
  ) {}

  async backfill(input: { dryRun?: boolean; limit?: number } = {}) {
    const limit = Math.min(Math.max(input.limit ?? 500, 1), 5000);
    const dryRun = input.dryRun === true;

    const report = {
      dryRun,
      scanned: { collections: 0, manualSettlements: 0, payouts: 0, refunds: 0 },
      wouldPost: 0,
      posted: 0,
      alreadyPresent: 0,
      unmappable: [] as Array<{ type: string; publicId: string; reason: string }>,
    };

    const post = async (inputEvent: Parameters<LedgerService['post']>[0]) => {
      report.wouldPost += 1;
      if (dryRun) return;
      const result = await this.ledger.post({ ...inputEvent, source: 'BACKFILL' });
      if (result.posted) report.posted += 1;
      else if (result.skipped === 'DUPLICATE') report.alreadyPresent += 1;
    };

    // ---- gateway collections -------------------------------------------------
    const collections = await this.prisma.paymentTransaction.findMany({
      where: { kind: 'COLLECTION', status: { in: ['PAID', 'REFUNDED'] } },
      orderBy: { id: 'asc' },
      take: limit,
      select: {
        publicId: true,
        amountPaise: true,
        commissionPaise: true,
        currency: true,
        paidAt: true,
        createdAt: true,
      },
    });
    for (const tx of collections) {
      report.scanned.collections += 1;
      if (tx.amountPaise <= 0n) {
        report.unmappable.push({ type: 'COLLECTION', publicId: tx.publicId, reason: 'non-positive amount' });
        continue;
      }
      if (tx.commissionPaise > tx.amountPaise) {
        report.unmappable.push({ type: 'COLLECTION', publicId: tx.publicId, reason: 'commission exceeds amount' });
        continue;
      }
      await post({
        eventKey: eventKeys.collectionConfirmed(tx.publicId),
        eventType: EVENT.COLLECTION_CONFIRMED,
        referenceType: 'PAYMENT',
        referencePublicId: tx.publicId,
        occurredAt: tx.paidAt ?? tx.createdAt,
        currency: tx.currency,
        metadata: { backfilled: true },
        legs: collectionConfirmedLegs({
          grossPaise: tx.amountPaise,
          commissionPaise: tx.commissionPaise,
        }),
      });
    }

    // ---- manual settlements --------------------------------------------------
    const manual = await this.prisma.paymentTransaction.findMany({
      where: { kind: 'MANUAL_SETTLEMENT', status: 'PAID' },
      orderBy: { id: 'asc' },
      take: limit,
      select: {
        publicId: true,
        commissionPaise: true,
        currency: true,
        paidAt: true,
        createdAt: true,
      },
    });
    for (const tx of manual) {
      report.scanned.manualSettlements += 1;
      if (tx.commissionPaise <= 0n) {
        // Nothing of accounting value: the employer paid the workers directly and
        // SWON earned no commission on this row.
        report.unmappable.push({
          type: 'MANUAL_SETTLEMENT',
          publicId: tx.publicId,
          reason: 'zero commission — no receivable to record',
        });
        continue;
      }
      await post({
        eventKey: eventKeys.manualSettlement(tx.publicId),
        eventType: EVENT.MANUAL_SETTLEMENT,
        referenceType: 'PAYMENT',
        referencePublicId: tx.publicId,
        occurredAt: tx.paidAt ?? tx.createdAt,
        currency: tx.currency,
        metadata: { backfilled: true },
        legs: manualSettlementLegs({ commissionPaise: tx.commissionPaise }),
      });
    }

    // ---- payouts already paid ------------------------------------------------
    const payouts = await this.prisma.payout.findMany({
      where: { status: 'PAID' },
      orderBy: { id: 'asc' },
      take: limit,
      select: { publicId: true, amountPaise: true, paidAt: true, createdAt: true },
    });
    for (const payout of payouts) {
      report.scanned.payouts += 1;
      if (payout.amountPaise <= 0n) {
        report.unmappable.push({ type: 'PAYOUT', publicId: payout.publicId, reason: 'non-positive amount' });
        continue;
      }
      await post({
        eventKey: eventKeys.payoutPaid(payout.publicId),
        eventType: EVENT.PAYOUT_PAID,
        referenceType: 'PAYOUT',
        referencePublicId: payout.publicId,
        occurredAt: payout.paidAt ?? payout.createdAt,
        metadata: { backfilled: true },
        legs: payoutPaidLegs({ netPaise: payout.amountPaise }),
      });
    }

    // ---- refunds already succeeded ------------------------------------------
    const refunds = await this.prisma.paymentRefund.findMany({
      where: { status: 'SUCCEEDED' },
      orderBy: { id: 'asc' },
      take: limit,
      select: {
        amountPaise: true,
        processedAt: true,
        createdAt: true,
        transaction: {
          select: { publicId: true, amountPaise: true, commissionPaise: true, currency: true },
        },
      },
    });
    for (const refund of refunds) {
      report.scanned.refunds += 1;
      const tx = refund.transaction;
      if (tx.amountPaise <= 0n || tx.commissionPaise > tx.amountPaise) {
        report.unmappable.push({
          type: 'REFUND',
          publicId: tx.publicId,
          reason: 'collection totals are not a valid collectable amount',
        });
        continue;
      }
      await post({
        eventKey: eventKeys.refundSucceeded(tx.publicId),
        eventType: EVENT.REFUND_SUCCEEDED,
        referenceType: 'PAYMENT',
        referencePublicId: tx.publicId,
        occurredAt: refund.processedAt ?? refund.createdAt,
        currency: tx.currency,
        metadata: { backfilled: true },
        legs: refundSucceededLegs({
          grossPaise: tx.amountPaise,
          commissionPaise: tx.commissionPaise,
        }),
      });
    }

    this.logger.log(
      `backfill${dryRun ? ' (dry run)' : ''}: would post ${report.wouldPost}, posted ${report.posted}, already present ${report.alreadyPresent}, unmappable ${report.unmappable.length}`,
    );
    return report;
  }
}
