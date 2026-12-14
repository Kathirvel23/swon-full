var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EVENT, collectionConfirmedLegs, eventKeys, manualSettlementLegs, payoutPaidLegs, refundSucceededLegs, } from './ledger-posting.js';
import { LedgerService } from './ledger.service.js';
let LedgerBackfillService = class LedgerBackfillService {
    prisma;
    ledger;
    logger = new Logger('LedgerBackfill');
    constructor(prisma, ledger) {
        this.prisma = prisma;
        this.ledger = ledger;
    }
    async backfill(input = {}) {
        const limit = Math.min(Math.max(input.limit ?? 500, 1), 5000);
        const dryRun = input.dryRun === true;
        const report = {
            dryRun,
            scanned: { collections: 0, manualSettlements: 0, payouts: 0, refunds: 0 },
            wouldPost: 0,
            posted: 0,
            alreadyPresent: 0,
            unmappable: [],
        };
        const post = async (inputEvent) => {
            report.wouldPost += 1;
            if (dryRun)
                return;
            const result = await this.ledger.post({ ...inputEvent, source: 'BACKFILL' });
            if (result.posted)
                report.posted += 1;
            else if (result.skipped === 'DUPLICATE')
                report.alreadyPresent += 1;
        };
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
        this.logger.log(`backfill${dryRun ? ' (dry run)' : ''}: would post ${report.wouldPost}, posted ${report.posted}, already present ${report.alreadyPresent}, unmappable ${report.unmappable.length}`);
        return report;
    }
};
LedgerBackfillService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        LedgerService])
], LedgerBackfillService);
export { LedgerBackfillService };
//# sourceMappingURL=ledger-backfill.service.js.map