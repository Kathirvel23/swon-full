import { Injectable } from '@nestjs/common';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Chart of accounts (Phase 2).
 *
 * The fund flow the chart models is SWON's actual Phase 1 flow: the employer pays
 * the gross wage to the platform, the platform keeps commission and owes the net
 * to the worker.
 *
 *   collection confirmed   DR PLATFORM_CLEARING   gross
 *                          CR WORKER_PAYABLE      net
 *                          CR PLATFORM_REVENUE    commission
 *
 *   payout paid            DR WORKER_PAYABLE      net
 *                          CR PLATFORM_CLEARING   net
 *
 *   refund of a collection DR WORKER_PAYABLE      net
 *                          DR PLATFORM_REVENUE    commission
 *                          CR PLATFORM_CLEARING   gross
 *
 *   manual settlement      DR EMPLOYER_RECEIVABLE commission
 *                          CR PLATFORM_REVENUE    commission
 *     (the employer paid the workers off-platform; SWON's only claim is its
 *      commission, which the employer still owes)
 *
 *   provider fee/tax       DR GATEWAY_FEES / TAX_PAYABLE
 *                          CR PLATFORM_CLEARING
 *     (only from authoritative settlement data — never assumed zero)
 *
 * REFUND_CLEARING is reserved for the Phase 3 case where a worker has already
 * been paid and the refund must be recovered from the platform's own funds; it is
 * not posted in Phase 2 because refunds are refused once a payout is PAID.
 *
 * EMPLOYER_RECEIVABLE is only used for the commission a manual settlement leaves
 * owing; gateway collections are prepaid, so no receivable arises there.
 */
export const LEDGER_ACCOUNTS = [
  'EMPLOYER_RECEIVABLE',
  'PLATFORM_CLEARING',
  'PLATFORM_REVENUE',
  'WORKER_PAYABLE',
  'GATEWAY_FEES',
  'TAX_PAYABLE',
  'REFUND_CLEARING',
] as const;

export type LedgerAccount = (typeof LEDGER_ACCOUNTS)[number];
export type LedgerDirection = 'DEBIT' | 'CREDIT';

export interface LedgerLeg {
  account: LedgerAccount;
  direction: LedgerDirection;
  amountPaise: bigint;
}

export type LedgerSource = 'LIVE' | 'BACKFILL';

export interface PostLedgerEventInput {
  /** Idempotency key, e.g. `COLLECTION_CONFIRMED:<transactionPublicId>`. */
  eventKey: string;
  eventType: string;
  referenceType: 'PAYMENT' | 'PAYOUT' | 'REFUND' | 'SETTLEMENT' | 'ADJUSTMENT';
  referencePublicId: string;
  occurredAt?: Date;
  currency?: string;
  source?: LedgerSource;
  metadata?: Record<string, unknown>;
  legs: LedgerLeg[];
}

export interface PostLedgerResult {
  posted: boolean;
  /** Why nothing was posted, for callers that need to log/observe it. */
  skipped?: 'DUPLICATE' | 'ZERO_EVENT';
  eventPublicId?: string;
}

/** Minimal transaction surface — keeps the service testable without a DB. */
export interface LedgerTx {
  ledgerEvent: {
    findUnique(args: { where: { eventKey: string } }): Promise<{ id: bigint; publicId: string } | null>;
    create(args: {
      data: {
        eventKey: string;
        eventType: string;
        referenceType: string;
        referencePublicId: string;
        currency: string;
        debitPaise: bigint;
        creditPaise: bigint;
        entryCount: number;
        source: string;
        occurredAt: Date;
        metadata?: unknown;
      };
    }): Promise<{ id: bigint; publicId: string }>;
  };
  ledgerEntry: {
    createMany(args: {
      data: Array<{
        eventId: bigint;
        accountCode: string;
        direction: string;
        amountPaise: bigint;
        currency: string;
      }>;
    }): Promise<{ count: number }>;
  };
}

export interface LedgerValidation {
  debitPaise: bigint;
  creditPaise: bigint;
}

/**
 * Pure validation so the same rule is applied by the live path, the backfill and
 * the tests: positive integer paise, known accounts, debits === credits, ≥2 legs.
 * A zero-amount leg is rejected rather than silently dropped — the caller must
 * decide what a zero commission means.
 */
export function validateLegs(legs: LedgerLeg[]): LedgerValidation {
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
    if (leg.direction === 'DEBIT') debitPaise += leg.amountPaise;
    else creditPaise += leg.amountPaise;
  }
  if (debitPaise !== creditPaise) {
    throw new ApiError(
      'LEDGER_UNBALANCED',
      `Ledger event does not balance: debits ${debitPaise} vs credits ${creditPaise}`,
    );
  }
  return { debitPaise, creditPaise };
}

/** Applies an event's net effect on one account (debit-positive convention). */
export function accountDelta(legs: LedgerLeg[], account: LedgerAccount): bigint {
  let delta = 0n;
  for (const leg of legs) {
    if (leg.account !== account) continue;
    delta += leg.direction === 'DEBIT' ? leg.amountPaise : -leg.amountPaise;
  }
  return delta;
}

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Post one balanced event inside the caller's transaction, so the accounting
   * entry and the status change it describes commit together (or not at all).
   * Posting the same eventKey twice is a no-op.
   */
  async postInTransaction(tx: LedgerTx, input: PostLedgerEventInput): Promise<PostLedgerResult> {
    if (!input.eventKey || !input.referencePublicId) {
      throw new ApiError('VALIDATION_FAILED', 'Ledger events need an event key and a reference');
    }
    const legs = input.legs.filter((leg) => leg.amountPaise > 0n);
    if (legs.length < 2) {
      // Nothing of accounting value happened (e.g. a zero-commission settlement).
      return { posted: false, skipped: 'ZERO_EVENT' };
    }
    const totals = validateLegs(legs);

    const existing = await tx.ledgerEvent.findUnique({ where: { eventKey: input.eventKey } });
    if (existing) return { posted: false, skipped: 'DUPLICATE', eventPublicId: existing.publicId };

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
        ...(input.metadata ? { metadata: input.metadata as never } : {}),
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

  /** Convenience for callers that own their own transaction boundary. */
  async post(input: PostLedgerEventInput): Promise<PostLedgerResult> {
    return this.prisma.$transaction((tx) => this.postInTransaction(tx as unknown as LedgerTx, input));
  }

  // ------------------------------------------------------------------ reads

  async listEvents(filter: {
    reference?: string;
    eventType?: string;
    account?: string;
    from?: Date;
    to?: Date;
    limit?: number;
    offset?: number;
  }) {
    const take = Math.min(Math.max(filter.limit ?? 25, 1), 100);
    const skip = Math.max(filter.offset ?? 0, 0);
    const where: Record<string, unknown> = {};
    if (filter.eventType) where.eventType = filter.eventType;
    if (filter.from || filter.to) {
      where.occurredAt = {
        ...(filter.from ? { gte: filter.from } : {}),
        ...(filter.to ? { lte: filter.to } : {}),
      };
    }
    if (filter.account) where.entries = { some: { accountCode: filter.account } };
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
        where: where as never,
        orderBy: { occurredAt: 'desc' },
        take,
        skip,
        include: { entries: { orderBy: { id: 'asc' } } },
      }),
      this.prisma.ledgerEvent.count({ where: where as never }),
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

  async getEvent(publicId: string) {
    const event = await this.prisma.ledgerEvent.findUnique({
      where: { publicId },
      include: { entries: { orderBy: { id: 'asc' } } },
    });
    if (!event) throw new ApiError('NOT_FOUND', 'Ledger event not found');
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
}
