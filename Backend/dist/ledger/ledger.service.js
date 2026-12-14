var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
export const LEDGER_ACCOUNTS = [
    'EMPLOYER_RECEIVABLE',
    'PLATFORM_CLEARING',
    'PLATFORM_REVENUE',
    'WORKER_PAYABLE',
    'GATEWAY_FEES',
    'TAX_PAYABLE',
    'REFUND_CLEARING',
];
export function validateLegs(legs) {
    if (!Array.isArray(legs) || legs.length < 2) {
        throw new ApiError('LEDGER_UNBALANCED', 'A ledger event needs at least two legs');
    }
    let debitPaise = 0n;
    let creditPaise = 0n;
    for (const leg of legs) {
        if (!LEDGER_ACCOUNTS.includes(leg.account)) {
            throw new ApiError('VALIDATION_FAILED', `Unknown ledger account: ${String(leg.account)}`);
        }
        if (leg.direction !== 'DEBIT' && leg.direction !== 'CREDIT') {
            throw new ApiError('VALIDATION_FAILED', `Unknown ledger direction: ${String(leg.direction)}`);
        }
        if (typeof leg.amountPaise !== 'bigint' || leg.amountPaise <= 0n) {
            throw new ApiError('LEDGER_UNBALANCED', 'Ledger amounts must be positive integer paise');
        }
        if (leg.direction === 'DEBIT')
            debitPaise += leg.amountPaise;
        else
            creditPaise += leg.amountPaise;
    }
    if (debitPaise !== creditPaise) {
        throw new ApiError('LEDGER_UNBALANCED', `Ledger event does not balance: debits ${debitPaise} vs credits ${creditPaise}`);
    }
    return { debitPaise, creditPaise };
}
export function accountDelta(legs, account) {
    let delta = 0n;
    for (const leg of legs) {
        if (leg.account !== account)
            continue;
        delta += leg.direction === 'DEBIT' ? leg.amountPaise : -leg.amountPaise;
    }
    return delta;
}
let LedgerService = class LedgerService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async postInTransaction(tx, input) {
        if (!input.eventKey || !input.referencePublicId) {
            throw new ApiError('VALIDATION_FAILED', 'Ledger events need an event key and a reference');
        }
        const legs = input.legs.filter((leg) => leg.amountPaise > 0n);
        if (legs.length < 2) {
            return { posted: false, skipped: 'ZERO_EVENT' };
        }
        const totals = validateLegs(legs);
        const existing = await tx.ledgerEvent.findUnique({ where: { eventKey: input.eventKey } });
        if (existing)
            return { posted: false, skipped: 'DUPLICATE', eventPublicId: existing.publicId };
        const currency = input.currency ?? 'INR';
        const event = await tx.ledgerEvent.create({
            data: {
                eventKey: input.eventKey,
                eventType: input.eventType,
                referenceType: input.referenceType,
                referencePublicId: input.referencePublicId,
                currency,
                debitPaise: totals.debitPaise,
                creditPaise: totals.creditPaise,
                entryCount: legs.length,
                source: input.source ?? 'LIVE',
                occurredAt: input.occurredAt ?? new Date(),
                ...(input.metadata ? { metadata: input.metadata } : {}),
            },
        });
        await tx.ledgerEntry.createMany({
            data: legs.map((leg) => ({
                eventId: event.id,
                accountCode: leg.account,
                direction: leg.direction,
                amountPaise: leg.amountPaise,
                currency,
            })),
        });
        return { posted: true, eventPublicId: event.publicId };
    }
    async post(input) {
        return this.prisma.$transaction((tx) => this.postInTransaction(tx, input));
    }
    async listEvents(filter) {
        const take = Math.min(Math.max(filter.limit ?? 25, 1), 100);
        const skip = Math.max(filter.offset ?? 0, 0);
        const where = {};
        if (filter.eventType)
            where.eventType = filter.eventType;
        if (filter.from || filter.to) {
            where.occurredAt = {
                ...(filter.from ? { gte: filter.from } : {}),
                ...(filter.to ? { lte: filter.to } : {}),
            };
        }
        if (filter.account)
            where.entries = { some: { accountCode: filter.account } };
        if (filter.reference) {
            where.OR = [
                { referencePublicId: filter.reference },
                { eventKey: filter.reference },
                { entries: { some: { publicId: filter.reference } } },
                { entries: { some: { publicId: { startsWith: filter.reference } } } },
            ];
        }
        const [rows, total] = await Promise.all([
            this.prisma.ledgerEvent.findMany({
                where: where,
                orderBy: { occurredAt: 'desc' },
                take,
                skip,
                include: { entries: { orderBy: { id: 'asc' } } },
            }),
            this.prisma.ledgerEvent.count({ where: where }),
        ]);
        return {
            data: rows.map((event) => ({
                publicId: event.publicId,
                eventType: event.eventType,
                referenceType: event.referenceType,
                referencePublicId: event.referencePublicId,
                currency: event.currency,
                debitPaise: event.debitPaise.toString(),
                creditPaise: event.creditPaise.toString(),
                balanced: event.debitPaise === event.creditPaise && event.entries.length === event.entryCount,
                source: event.source,
                occurredAt: event.occurredAt.toISOString(),
                postedAt: event.postedAt.toISOString(),
                entries: event.entries.map((entry) => ({
                    publicId: entry.publicId,
                    accountCode: entry.accountCode,
                    direction: entry.direction,
                    amountPaise: entry.amountPaise.toString(),
                    currency: entry.currency,
                })),
            })),
            meta: { total, limit: take, offset: skip },
        };
    }
    async getEvent(publicId) {
        const event = await this.prisma.ledgerEvent.findUnique({
            where: { publicId },
            include: { entries: { orderBy: { id: 'asc' } } },
        });
        if (!event)
            throw new ApiError('NOT_FOUND', 'Ledger event not found');
        return {
            publicId: event.publicId,
            eventKey: event.eventKey,
            eventType: event.eventType,
            referenceType: event.referenceType,
            referencePublicId: event.referencePublicId,
            currency: event.currency,
            debitPaise: event.debitPaise.toString(),
            creditPaise: event.creditPaise.toString(),
            entryCount: event.entryCount,
            balanced: event.debitPaise === event.creditPaise && event.entries.length === event.entryCount,
            source: event.source,
            occurredAt: event.occurredAt.toISOString(),
            postedAt: event.postedAt.toISOString(),
            metadata: event.metadata,
            entries: event.entries.map((entry) => ({
                publicId: entry.publicId,
                accountCode: entry.accountCode,
                direction: entry.direction,
                amountPaise: entry.amountPaise.toString(),
                currency: entry.currency,
                createdAt: entry.createdAt.toISOString(),
            })),
        };
    }
};
LedgerService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], LedgerService);
export { LedgerService };
//# sourceMappingURL=ledger.service.js.map