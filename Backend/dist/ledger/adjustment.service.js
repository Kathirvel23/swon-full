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
import { ConfigService } from '@nestjs/config';
import { ApiError } from '../common/api-error.js';
import { todayIst } from '../common/ist.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerService } from './ledger.service.js';
export const ADJUSTMENT_TYPES = {
    EMPLOYER_RECEIVABLE_COLLECTED: {
        debit: 'PLATFORM_CLEARING',
        credit: 'EMPLOYER_RECEIVABLE',
        description: 'Commission owed from an off-platform settlement was received',
    },
};
export const ADJUSTMENT_TYPE_NAMES = Object.keys(ADJUSTMENT_TYPES);
let AdjustmentService = class AdjustmentService {
    prisma;
    config;
    ledger;
    logger = new Logger('Adjustment');
    constructor(prisma, config, ledger) {
        this.prisma = prisma;
        this.config = config;
        this.ledger = ledger;
    }
    get approvalThreshold() {
        return BigInt(this.config.get('finance.adjustmentApprovalThresholdPaise') ?? 500_000);
    }
    get maxAdjustment() {
        return BigInt(this.config.get('finance.adjustmentMaxPaise') ?? 10_000_000);
    }
    async request(actorAccountId, input) {
        const type = (input.type ?? '').trim();
        const spec = ADJUSTMENT_TYPES[type];
        if (!spec) {
            throw new ApiError('VALIDATION_FAILED', `Unsupported adjustment type. Permitted: ${ADJUSTMENT_TYPE_NAMES.join(', ')}. Anything else needs an accountant-approved treatment.`);
        }
        const amount = this.parseAmount(input.amountPaise);
        if (amount > this.maxAdjustment) {
            throw new ApiError('VALIDATION_FAILED', 'Adjustment exceeds the configured maximum');
        }
        const reason = (input.reason ?? '').trim();
        if (reason.length < 10)
            throw new ApiError('VALIDATION_FAILED', 'A reason of at least 10 characters is required');
        const reference = (input.referencePublicId ?? '').trim();
        if (reference.length < 3)
            throw new ApiError('VALIDATION_FAILED', 'A supporting reference is required');
        const key = (input.idempotencyKey ?? '').trim();
        if (key.length < 8)
            throw new ApiError('VALIDATION_FAILED', 'An idempotency key is required');
        await this.assertPeriodOpen();
        const existing = await this.prisma.financialAdjustment.findUnique({ where: { idempotencyKey: key } });
        if (existing)
            return { duplicate: true, adjustment: this.dto(existing) };
        const requiresApproval = amount >= this.approvalThreshold;
        let created;
        try {
            created = await this.prisma.financialAdjustment.create({
                data: {
                    type,
                    idempotencyKey: key,
                    amountPaise: amount,
                    currency: 'INR',
                    debitAccount: spec.debit,
                    creditAccount: spec.credit,
                    referenceType: (input.referenceType ?? 'PAYMENT').slice(0, 20),
                    referencePublicId: reference.slice(0, 64),
                    reason: reason.slice(0, 500),
                    status: requiresApproval ? 'PENDING_APPROVAL' : 'APPROVED',
                    requiresApproval,
                    requestedByAccountId: actorAccountId,
                    ...(requiresApproval ? {} : { approvedByAccountId: actorAccountId, approvedAt: new Date() }),
                },
            });
        }
        catch (e) {
            if (e.code === 'P2002') {
                const raced = await this.prisma.financialAdjustment.findUnique({ where: { idempotencyKey: key } });
                if (raced)
                    return { duplicate: true, adjustment: this.dto(raced) };
            }
            throw e;
        }
        if (!requiresApproval) {
            await this.post(created.id, actorAccountId, 'auto-approved below threshold');
            const posted = await this.prisma.financialAdjustment.findUniqueOrThrow({ where: { id: created.id } });
            return { duplicate: false, adjustment: this.dto(posted) };
        }
        return { duplicate: false, adjustment: this.dto(created) };
    }
    async approve(actorAccountId, publicId, note) {
        const row = await this.prisma.financialAdjustment.findUnique({ where: { publicId } });
        if (!row)
            throw new ApiError('NOT_FOUND', 'Adjustment not found');
        if (row.status !== 'PENDING_APPROVAL') {
            throw new ApiError('STATE_INVALID', `Adjustment is ${row.status}, not awaiting approval`);
        }
        if (row.requestedByAccountId === actorAccountId) {
            throw new ApiError('FORBIDDEN', 'The requester cannot approve their own adjustment');
        }
        await this.assertPeriodOpen();
        const claimed = await this.prisma.financialAdjustment.updateMany({
            where: { id: row.id, status: 'PENDING_APPROVAL' },
            data: { status: 'APPROVED', approvedByAccountId: actorAccountId, approvedAt: new Date() },
        });
        if (claimed.count !== 1) {
            throw new ApiError('STATE_INVALID', 'Adjustment is no longer awaiting approval');
        }
        await this.post(row.id, actorAccountId, note);
        const posted = await this.prisma.financialAdjustment.findUniqueOrThrow({ where: { id: row.id } });
        return this.dto(posted);
    }
    async reject(actorAccountId, publicId, note) {
        const row = await this.prisma.financialAdjustment.findUnique({ where: { publicId } });
        if (!row)
            throw new ApiError('NOT_FOUND', 'Adjustment not found');
        if (row.status !== 'PENDING_APPROVAL')
            throw new ApiError('STATE_INVALID', 'Only a pending adjustment can be rejected');
        const clean = (note ?? '').trim();
        if (clean.length < 5)
            throw new ApiError('VALIDATION_FAILED', 'A rejection note is required');
        await this.prisma.$transaction(async (tx) => {
            await tx.financialAdjustment.update({
                where: { id: row.id },
                data: { status: 'REJECTED', note: clean.slice(0, 500), approvedByAccountId: actorAccountId, approvedAt: new Date() },
            });
            await tx.auditLog.create({
                data: {
                    actorAccountId,
                    actorRole: 'ADMIN',
                    action: 'ADJUSTMENT_REJECTED',
                    entityType: 'ADJUSTMENT',
                    entityPublicId: publicId,
                    afterJson: { note: clean },
                },
            });
        });
        return { publicId, status: 'REJECTED' };
    }
    async reverse(actorAccountId, publicId, reason) {
        const row = await this.prisma.financialAdjustment.findUnique({ where: { publicId } });
        if (!row)
            throw new ApiError('NOT_FOUND', 'Adjustment not found');
        if (row.status !== 'POSTED')
            throw new ApiError('STATE_INVALID', 'Only a posted adjustment can be reversed');
        const clean = (reason ?? '').trim();
        if (clean.length < 10)
            throw new ApiError('VALIDATION_FAILED', 'A reversal reason of at least 10 characters is required');
        await this.assertPeriodOpen();
        const eventPublicId = await this.prisma.$transaction(async (tx) => {
            const event = await this.ledger.postInTransaction(tx, {
                eventKey: `ADJUSTMENT_REVERSAL:${row.idempotencyKey}`,
                eventType: 'ADJUSTMENT_REVERSAL',
                referenceType: 'ADJUSTMENT',
                referencePublicId: row.publicId,
                occurredAt: new Date(),
                currency: row.currency,
                metadata: { reason: clean, type: row.type },
                legs: [
                    { account: row.creditAccount, direction: 'DEBIT', amountPaise: row.amountPaise },
                    { account: row.debitAccount, direction: 'CREDIT', amountPaise: row.amountPaise },
                ],
            });
            await tx.financialAdjustment.update({
                where: { id: row.id },
                data: { status: 'REVERSED', reversalEventPublicId: event.eventPublicId ?? null, note: clean.slice(0, 500) },
            });
            await tx.auditLog.create({
                data: {
                    actorAccountId,
                    actorRole: 'ADMIN',
                    action: 'ADJUSTMENT_REVERSED',
                    entityType: 'ADJUSTMENT',
                    entityPublicId: row.publicId,
                    afterJson: { reason: clean, event: event.eventPublicId },
                },
            });
            return event.eventPublicId ?? null;
        });
        return { publicId, status: 'REVERSED', eventPublicId };
    }
    async list(status) {
        const rows = await this.prisma.financialAdjustment.findMany({
            where: status ? { status } : {},
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        return rows.map((row) => this.dto(row));
    }
    async post(id, actorAccountId, note) {
        const row = await this.prisma.financialAdjustment.findUniqueOrThrow({ where: { id } });
        if (row.status === 'POSTED')
            return;
        const eventPublicId = await this.prisma.$transaction(async (tx) => {
            const event = await this.ledger.postInTransaction(tx, {
                eventKey: `ADJUSTMENT:${row.idempotencyKey}`,
                eventType: 'ADJUSTMENT',
                referenceType: 'ADJUSTMENT',
                referencePublicId: row.publicId,
                occurredAt: new Date(),
                currency: row.currency,
                metadata: {
                    type: row.type,
                    reason: row.reason,
                    reference: row.referencePublicId,
                    requestedBy: row.requestedByAccountId.toString(),
                },
                legs: [
                    { account: row.debitAccount, direction: 'DEBIT', amountPaise: row.amountPaise },
                    { account: row.creditAccount, direction: 'CREDIT', amountPaise: row.amountPaise },
                ],
            });
            await tx.financialAdjustment.update({
                where: { id: row.id },
                data: {
                    status: 'POSTED',
                    postedAt: new Date(),
                    ledgerEventPublicId: event.eventPublicId ?? null,
                    note: note ? note.slice(0, 500) : row.note,
                },
            });
            await tx.auditLog.create({
                data: {
                    actorAccountId,
                    actorRole: 'ADMIN',
                    action: 'ADJUSTMENT_POSTED',
                    entityType: 'ADJUSTMENT',
                    entityPublicId: row.publicId,
                    afterJson: {
                        type: row.type,
                        amountPaise: row.amountPaise.toString(),
                        debit: row.debitAccount,
                        credit: row.creditAccount,
                        event: event.eventPublicId,
                    },
                },
            });
            return event.eventPublicId ?? null;
        });
        this.logger.log(`posted adjustment ${row.publicId} (${row.type}) event=${eventPublicId ?? 'n/a'}`);
    }
    async assertPeriodOpen() {
        const periodKey = todayIst().slice(0, 7);
        const period = await this.prisma.financialPeriod.findUnique({ where: { periodKey } });
        if (period?.status === 'CLOSED') {
            throw new ApiError('STATE_INVALID', `${periodKey} is closed — post into an open period`);
        }
    }
    parseAmount(raw) {
        if (typeof raw === 'number') {
            if (!Number.isSafeInteger(raw))
                throw new ApiError('VALIDATION_FAILED', 'amountPaise must be an integer');
            if (raw <= 0)
                throw new ApiError('VALIDATION_FAILED', 'amountPaise must be positive');
            return BigInt(raw);
        }
        if (!/^\d+$/.test(String(raw ?? ''))) {
            throw new ApiError('VALIDATION_FAILED', 'amountPaise must be a positive whole number of paise');
        }
        const value = BigInt(String(raw));
        if (value <= 0n)
            throw new ApiError('VALIDATION_FAILED', 'amountPaise must be positive');
        return value;
    }
    dto(row) {
        return {
            publicId: row.publicId,
            type: row.type,
            amountPaise: row.amountPaise.toString(),
            currency: row.currency,
            debitAccount: row.debitAccount,
            creditAccount: row.creditAccount,
            referenceType: row.referenceType,
            referencePublicId: row.referencePublicId,
            reason: row.reason,
            status: row.status,
            requiresApproval: row.requiresApproval,
            requestedBy: row.requestedByAccountId.toString(),
            approvedBy: row.approvedByAccountId?.toString() ?? null,
            ledgerEventPublicId: row.ledgerEventPublicId,
            reversalEventPublicId: row.reversalEventPublicId,
            createdAt: row.createdAt.toISOString(),
            postedAt: row.postedAt?.toISOString() ?? null,
        };
    }
};
AdjustmentService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        ConfigService,
        LedgerService])
], AdjustmentService);
export { AdjustmentService };
//# sourceMappingURL=adjustment.service.js.map