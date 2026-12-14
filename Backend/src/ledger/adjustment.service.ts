import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ApiError } from '../common/api-error.js';
import { todayIst } from '../common/ist.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LedgerService, type LedgerAccount, type LedgerTx } from './ledger.service.js';

/**
 * Phase 3.3 — explicit adjustments.
 *
 * There is no free-form ledger editor. A permitted adjustment TYPE fixes the
 * debit/credit pair; anything else is refused rather than guessed. Material
 * amounts need a second admin (requester ≠ approver), and a posted adjustment is
 * corrected only by a compensating reversal event.
 *
 * Permitted today (unambiguous, no tax or policy judgement):
 *   EMPLOYER_RECEIVABLE_COLLECTED
 *     DR PLATFORM_CLEARING / CR EMPLOYER_RECEIVABLE
 *     Someone actually paid SWON the commission it was owed for a manual
 *     settlement. Cash in, receivable down.
 *
 * Deliberately NOT permitted (needs accountant approval before it exists):
 *   receivable write-offs, revenue corrections, fee refunds, tax adjustments,
 *   chargeback settlements — each needs a treatment decision, not a mapping.
 */
export const ADJUSTMENT_TYPES = {
  EMPLOYER_RECEIVABLE_COLLECTED: {
    debit: 'PLATFORM_CLEARING' as LedgerAccount,
    credit: 'EMPLOYER_RECEIVABLE' as LedgerAccount,
    description: 'Commission owed from an off-platform settlement was received',
  },
} as const;

export type AdjustmentType = keyof typeof ADJUSTMENT_TYPES;

export const ADJUSTMENT_TYPE_NAMES = Object.keys(ADJUSTMENT_TYPES) as AdjustmentType[];

@Injectable()
export class AdjustmentService {
  private readonly logger = new Logger('Adjustment');

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly ledger: LedgerService,
  ) {}

  private get approvalThreshold(): bigint {
    return BigInt(this.config.get<string | number>('finance.adjustmentApprovalThresholdPaise') ?? 500_000);
  }

  private get maxAdjustment(): bigint {
    return BigInt(this.config.get<string | number>('finance.adjustmentMaxPaise') ?? 10_000_000);
  }

  async request(
    actorAccountId: bigint,
    input: {
      type: string;
      amountPaise: string | number;
      referenceType?: string;
      referencePublicId: string;
      reason: string;
      idempotencyKey: string;
    },
  ) {
    const type = (input.type ?? '').trim() as AdjustmentType;
    const spec = ADJUSTMENT_TYPES[type];
    if (!spec) {
      throw new ApiError(
        'VALIDATION_FAILED',
        `Unsupported adjustment type. Permitted: ${ADJUSTMENT_TYPE_NAMES.join(', ')}. Anything else needs an accountant-approved treatment.`,
      );
    }
    const amount = this.parseAmount(input.amountPaise);
    if (amount > this.maxAdjustment) {
      throw new ApiError('VALIDATION_FAILED', 'Adjustment exceeds the configured maximum');
    }
    const reason = (input.reason ?? '').trim();
    if (reason.length < 10) throw new ApiError('VALIDATION_FAILED', 'A reason of at least 10 characters is required');
    const reference = (input.referencePublicId ?? '').trim();
    if (reference.length < 3) throw new ApiError('VALIDATION_FAILED', 'A supporting reference is required');
    const key = (input.idempotencyKey ?? '').trim();
    if (key.length < 8) throw new ApiError('VALIDATION_FAILED', 'An idempotency key is required');

    await this.assertPeriodOpen();

    const existing = await this.prisma.financialAdjustment.findUnique({ where: { idempotencyKey: key } });
    if (existing) return { duplicate: true as const, adjustment: this.dto(existing) };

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
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        const raced = await this.prisma.financialAdjustment.findUnique({ where: { idempotencyKey: key } });
        if (raced) return { duplicate: true as const, adjustment: this.dto(raced) };
      }
      throw e;
    }

    // Below the threshold the requester may post it directly — a small, fully
    // audited correction that still cannot touch an arbitrary account.
    if (!requiresApproval) {
      await this.post(created.id, actorAccountId, 'auto-approved below threshold');
      const posted = await this.prisma.financialAdjustment.findUniqueOrThrow({ where: { id: created.id } });
      return { duplicate: false as const, adjustment: this.dto(posted) };
    }

    return { duplicate: false as const, adjustment: this.dto(created) };
  }

  async approve(actorAccountId: bigint, publicId: string, note: string) {
    const row = await this.prisma.financialAdjustment.findUnique({ where: { publicId } });
    if (!row) throw new ApiError('NOT_FOUND', 'Adjustment not found');
    if (row.status !== 'PENDING_APPROVAL') {
      throw new ApiError('STATE_INVALID', `Adjustment is ${row.status}, not awaiting approval`);
    }
    if (row.requestedByAccountId === actorAccountId) {
      throw new ApiError('FORBIDDEN', 'The requester cannot approve their own adjustment');
    }
    await this.assertPeriodOpen();

    // Compare-and-set: two admins clicking approve at the same time must result in
    // exactly one approval and one posting, not two 200s racing to post.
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

  async reject(actorAccountId: bigint, publicId: string, note: string) {
    const row = await this.prisma.financialAdjustment.findUnique({ where: { publicId } });
    if (!row) throw new ApiError('NOT_FOUND', 'Adjustment not found');
    if (row.status !== 'PENDING_APPROVAL') throw new ApiError('STATE_INVALID', 'Only a pending adjustment can be rejected');
    const clean = (note ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A rejection note is required');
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
          afterJson: { note: clean } as never,
        },
      });
    });
    return { publicId, status: 'REJECTED' };
  }

  /** A posted adjustment is corrected by a compensating event, never an edit. */
  async reverse(actorAccountId: bigint, publicId: string, reason: string) {
    const row = await this.prisma.financialAdjustment.findUnique({ where: { publicId } });
    if (!row) throw new ApiError('NOT_FOUND', 'Adjustment not found');
    if (row.status !== 'POSTED') throw new ApiError('STATE_INVALID', 'Only a posted adjustment can be reversed');
    const clean = (reason ?? '').trim();
    if (clean.length < 10) throw new ApiError('VALIDATION_FAILED', 'A reversal reason of at least 10 characters is required');
    await this.assertPeriodOpen();

    const eventPublicId = await this.prisma.$transaction(async (tx) => {
      const event = await this.ledger.postInTransaction(tx as unknown as LedgerTx, {
        eventKey: `ADJUSTMENT_REVERSAL:${row.idempotencyKey}`,
        eventType: 'ADJUSTMENT_REVERSAL',
        referenceType: 'ADJUSTMENT',
        referencePublicId: row.publicId,
        occurredAt: new Date(),
        currency: row.currency,
        metadata: { reason: clean, type: row.type },
        legs: [
          { account: row.creditAccount as LedgerAccount, direction: 'DEBIT', amountPaise: row.amountPaise },
          { account: row.debitAccount as LedgerAccount, direction: 'CREDIT', amountPaise: row.amountPaise },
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
          afterJson: { reason: clean, event: event.eventPublicId } as never,
        },
      });
      return event.eventPublicId ?? null;
    });

    return { publicId, status: 'REVERSED', eventPublicId };
  }

  async list(status?: string) {
    const rows = await this.prisma.financialAdjustment.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => this.dto(row));
  }

  // ------------------------------------------------------------------ internals

  private async post(id: bigint, actorAccountId: bigint, note: string) {
    const row = await this.prisma.financialAdjustment.findUniqueOrThrow({ where: { id } });
    if (row.status === 'POSTED') return;

    const eventPublicId = await this.prisma.$transaction(async (tx) => {
      const event = await this.ledger.postInTransaction(tx as unknown as LedgerTx, {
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
          { account: row.debitAccount as LedgerAccount, direction: 'DEBIT', amountPaise: row.amountPaise },
          { account: row.creditAccount as LedgerAccount, direction: 'CREDIT', amountPaise: row.amountPaise },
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
          } as never,
        },
      });
      return event.eventPublicId ?? null;
    });

    this.logger.log(`posted adjustment ${row.publicId} (${row.type}) event=${eventPublicId ?? 'n/a'}`);
  }

  /** Adjustments cannot land in a month that has already been closed. */
  private async assertPeriodOpen(): Promise<void> {
    const periodKey = todayIst().slice(0, 7);
    const period = await this.prisma.financialPeriod.findUnique({ where: { periodKey } });
    if (period?.status === 'CLOSED') {
      throw new ApiError('STATE_INVALID', `${periodKey} is closed — post into an open period`);
    }
  }

  private parseAmount(raw: string | number): bigint {
    if (typeof raw === 'number') {
      if (!Number.isSafeInteger(raw)) throw new ApiError('VALIDATION_FAILED', 'amountPaise must be an integer');
      if (raw <= 0) throw new ApiError('VALIDATION_FAILED', 'amountPaise must be positive');
      return BigInt(raw);
    }
    if (!/^\d+$/.test(String(raw ?? ''))) {
      throw new ApiError('VALIDATION_FAILED', 'amountPaise must be a positive whole number of paise');
    }
    const value = BigInt(String(raw));
    if (value <= 0n) throw new ApiError('VALIDATION_FAILED', 'amountPaise must be positive');
    return value;
  }

  private dto(row: {
    publicId: string;
    type: string;
    amountPaise: bigint;
    currency: string;
    debitAccount: string;
    creditAccount: string;
    referenceType: string;
    referencePublicId: string;
    reason: string;
    status: string;
    requiresApproval: boolean;
    requestedByAccountId: bigint;
    approvedByAccountId: bigint | null;
    ledgerEventPublicId: string | null;
    reversalEventPublicId: string | null;
    createdAt: Date;
    postedAt: Date | null;
  }) {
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
}
