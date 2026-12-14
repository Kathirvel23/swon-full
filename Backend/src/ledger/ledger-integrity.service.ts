import { Injectable, Logger, Optional } from '@nestjs/common';

import { OpsAlertService } from '../finance/ops-alert.service.js';
import { RunLockService } from '../finance/ops-run-lock.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LEDGER_ACCOUNTS } from './ledger.service.js';

/**
 * Phase 2 ledger integrity sweep.
 *
 * Read-only: it reports, it never repairs. A discrepancy needs a reversing event
 * posted by a human, so the ledger stays a record of what happened rather than
 * something a cron job quietly rewrites.
 *
 * Checks:
 *  - the stored event totals balance and match the stored entry count
 *  - every entry amount is a positive integer and the account is in the chart
 *  - the sum of the entries equals the event totals (no half-written groups)
 *  - every paid collection / paid payout / successful refund has a ledger event
 *  - no two events claim the same (type, reference) pair
 */
@Injectable()
export class LedgerIntegrityService {
  private readonly logger = new Logger('LedgerIntegrity');

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly lock?: RunLockService,
    @Optional() private readonly alerts?: OpsAlertService,
  ) {}

  /**
   * @param alerts false skips operator alerting (used by the monthly report's
   *               read-only sweep and by dry runs).
   */
  async run(
    input: {
      from?: Date;
      to?: Date;
      dryRun?: boolean;
      actorAccountId?: bigint;
      source?: 'MANUAL' | 'CRON' | 'API';
      alerts?: boolean;
    } = {},
  ) {
    const startedAt = Date.now();
    const lockName = 'ledger_integrity';
    if (this.lock) {
      const acquired = await this.lock.acquire(lockName, input.source ?? 'MANUAL');
      if (!acquired) {
        return {
          skipped: true as const,
          reason: 'ALREADY_RUNNING',
          checkedAt: new Date().toISOString(),
          eventsChecked: 0,
          issueCount: 0,
          issues: [],
          missingLedgerEvents: [],
        };
      }
    }
    try {
      return await this.runLocked(input, startedAt);
    } finally {
      if (this.lock) await this.lock.release(lockName);
    }
  }

  private async runLocked(
    input: { from?: Date; to?: Date; dryRun?: boolean; actorAccountId?: bigint; source?: 'MANUAL' | 'CRON' | 'API'; alerts?: boolean },
    startedAt: number,
  ) {
    const occurredAt =
      input.from || input.to
        ? {
            ...(input.from ? { gte: input.from } : {}),
            ...(input.to ? { lte: input.to } : {}),
          }
        : undefined;
    const where = occurredAt ? { occurredAt } : {};

    const events = await this.prisma.ledgerEvent.findMany({
      where,
      include: { entries: true },
      orderBy: { occurredAt: 'asc' },
    });

    const issues: Array<Record<string, unknown>> = [];

    for (const event of events) {
      if (event.debitPaise !== event.creditPaise) {
        issues.push({
          code: 'UNBALANCED_EVENT',
          eventPublicId: event.publicId,
          detail: `debits ${event.debitPaise} vs credits ${event.creditPaise}`,
        });
      }
      if (event.entries.length !== event.entryCount) {
        issues.push({
          code: 'ENTRY_COUNT_MISMATCH',
          eventPublicId: event.publicId,
          detail: `stored ${event.entryCount}, found ${event.entries.length}`,
        });
      }
      let debits = 0n;
      let credits = 0n;
      for (const entry of event.entries) {
        if (entry.amountPaise <= 0n) {
          issues.push({
            code: 'NON_POSITIVE_AMOUNT',
            eventPublicId: event.publicId,
            entryPublicId: entry.publicId,
            detail: String(entry.amountPaise),
          });
        }
        if (!LEDGER_ACCOUNTS.includes(entry.accountCode as never)) {
          issues.push({
            code: 'UNKNOWN_ACCOUNT',
            eventPublicId: event.publicId,
            detail: entry.accountCode,
          });
        }
        if (entry.direction === 'DEBIT') debits += entry.amountPaise;
        else if (entry.direction === 'CREDIT') credits += entry.amountPaise;
        else {
          issues.push({
            code: 'INVALID_DIRECTION',
            eventPublicId: event.publicId,
            detail: entry.direction,
          });
        }
      }
      if (debits !== event.debitPaise || credits !== event.creditPaise) {
        issues.push({
          code: 'ENTRIES_DO_NOT_SUM',
          eventPublicId: event.publicId,
          detail: `entries D${debits}/C${credits} vs event D${event.debitPaise}/C${event.creditPaise}`,
        });
      }
    }

    // Duplicate event groups for the same business reference.
    const byReference = new Map<string, number>();
    for (const event of events) {
      const key = `${event.eventType}:${event.referencePublicId}`;
      byReference.set(key, (byReference.get(key) ?? 0) + 1);
    }
    for (const [key, count] of byReference) {
      if (count > 1) issues.push({ code: 'DUPLICATE_EVENT', detail: `${key} ×${count}` });
    }

    const missing = await this.findMissingEntries(where);

    const report = {
      checkedAt: new Date().toISOString(),
      from: input.from?.toISOString() ?? null,
      to: input.to?.toISOString() ?? null,
      dryRun: input.dryRun === true,
      eventsChecked: events.length,
      issueCount: issues.length + missing.length,
      issues,
      missingLedgerEvents: missing,
    };

    const durationMs = Date.now() - startedAt;

    // Phase 3.2: raise one alert per distinct problem code, and resolve the ones
    // that have cleared. Never repairs anything.
    if (!input.dryRun && this.alerts && input.alerts !== false) {
      const codes = [...new Set(report.issues.map((i) => String(i.code)))];
      for (const code of codes) {
        const examples = report.issues.filter((i) => String(i.code) === code).slice(0, 5);
        await this.alerts.raise({
          code: `INTEGRITY_${code}`,
          dedupeKey: `INTEGRITY_${code}`,
          severity: code === 'UNBALANCED_EVENT' || code === 'ENTRIES_DO_NOT_SUM' ? 'CRITICAL' : 'HIGH',
          summary: `${report.issues.length} integrity finding(s); ${code} ×${examples.length}`,
          payload: { code, count: report.issues.length, examples },
        });
      }
      for (const missing of report.missingLedgerEvents) {
        const code = String(missing.code);
        await this.alerts.raise({
          code: `INTEGRITY_${code}`,
          dedupeKey: `INTEGRITY_${code}`,
          severity: 'HIGH',
          summary: `Domain rows without a ledger event (${code})`,
          payload: { examples: report.missingLedgerEvents.slice(0, 5) },
        });
      }
      const active = new Set<string>(codes.map((c) => `INTEGRITY_${c}`));
      for (const missing of report.missingLedgerEvents) active.add(`INTEGRITY_${String(missing.code)}`);
      await this.alerts.resolveClear(Array.from(active), 'INTEGRITY_');
    }

    if (!input.dryRun) {
      await this.prisma.ledgerIntegrityRun.create({
        data: {
          status: report.issueCount === 0 ? 'OK' : 'ISSUES',
          fromAt: input.from ?? null,
          toAt: input.to ?? null,
          eventsChecked: report.eventsChecked,
          issueCount: report.issueCount,
          report: report as never,
          triggeredByAccountId: input.actorAccountId ?? null,
          source: input.source ?? 'MANUAL',
          durationMs,
        },
      });
    }

    this.logger.log(
      `integrity ${report.issueCount === 0 ? 'OK' : 'ISSUES'} — ${report.eventsChecked} events, ${report.issueCount} problems, ${durationMs}ms${input.dryRun ? ' (dry run)' : ''}`,
    );
    return { ...report, durationMs, source: input.source ?? 'MANUAL' };
  }

  /**
   * Domain rows that should have a ledger event but do not. This is what catches
   * "the status changed but the books never heard about it".
   */
  private async findMissingEntries(where: { occurredAt?: { gte?: Date; lte?: Date } }) {
    const range = where.occurredAt ?? {};
    const missing: Array<Record<string, unknown>> = [];

    const paidCollections = await this.prisma.paymentTransaction.findMany({
      where: {
        kind: 'COLLECTION',
        status: { in: ['PAID', 'REFUNDED'] },
        ...(range.gte || range.lte ? { paidAt: { ...(range.gte ? { gte: range.gte } : {}), ...(range.lte ? { lte: range.lte } : {}) } } : {}),
      },
      select: { publicId: true },
      take: 500,
      orderBy: { paidAt: 'desc' },
    });
    if (paidCollections.length > 0) {
      const keys = await this.prisma.ledgerEvent.findMany({
        where: {
          referenceType: 'PAYMENT',
          referencePublicId: { in: paidCollections.map((p) => p.publicId) },
        },
        select: { referencePublicId: true },
      });
      const seen = new Set(keys.map((k) => k.referencePublicId));
      for (const payment of paidCollections) {
        if (!seen.has(payment.publicId)) {
          missing.push({ code: 'MISSING_COLLECTION_EVENT', reference: payment.publicId });
        }
      }
    }

    const paidPayouts = await this.prisma.payout.findMany({
      where: {
        status: 'PAID',
        ...(range.gte || range.lte ? { paidAt: { ...(range.gte ? { gte: range.gte } : {}), ...(range.lte ? { lte: range.lte } : {}) } } : {}),
      },
      select: { publicId: true },
      take: 500,
      orderBy: { paidAt: 'desc' },
    });
    if (paidPayouts.length > 0) {
      const keys = await this.prisma.ledgerEvent.findMany({
        where: {
          referenceType: 'PAYOUT',
          referencePublicId: { in: paidPayouts.map((p) => p.publicId) },
        },
        select: { referencePublicId: true },
      });
      const seen = new Set(keys.map((k) => k.referencePublicId));
      for (const payout of paidPayouts) {
        if (!seen.has(payout.publicId)) {
          missing.push({ code: 'MISSING_PAYOUT_EVENT', reference: payout.publicId });
        }
      }
    }

    const refunds = await this.prisma.paymentRefund.findMany({
      where: {
        status: 'SUCCEEDED',
        ...(range.gte || range.lte
          ? { processedAt: { ...(range.gte ? { gte: range.gte } : {}), ...(range.lte ? { lte: range.lte } : {}) } }
          : {}),
      },
      select: { transaction: { select: { publicId: true } } },
      take: 500,
      orderBy: { processedAt: 'desc' },
    });
    if (refunds.length > 0) {
      const refs = refunds.map((r) => r.transaction.publicId);
      const keys = await this.prisma.ledgerEvent.findMany({
        where: { referenceType: 'PAYMENT', referencePublicId: { in: refs } },
        select: { referencePublicId: true, eventType: true },
      });
      const refunded = new Set(keys.filter((k) => k.eventType === 'REFUND_SUCCEEDED').map((k) => k.referencePublicId));
      for (const ref of refs) {
        if (!refunded.has(ref)) missing.push({ code: 'MISSING_REFUND_EVENT', reference: ref });
      }
    }

    return missing;
  }

  /** Latest stored sweep, for the admin dashboard. */
  async latest() {
    const run = await this.prisma.ledgerIntegrityRun.findFirst({ orderBy: { createdAt: 'desc' } });
    if (!run) return null;
    return {
      publicId: run.publicId,
      status: run.status,
      issueCount: run.issueCount,
      eventsChecked: run.eventsChecked,
      from: run.fromAt?.toISOString() ?? null,
      to: run.toAt?.toISOString() ?? null,
      checkedAt: run.createdAt.toISOString(),
      report: run.report,
    };
  }
}
