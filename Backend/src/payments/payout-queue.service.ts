import { Injectable, Logger, Inject, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { todayIst } from '../common/ist.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EVENT, eventKeys, payoutPaidLegs } from '../ledger/ledger-posting.js';
import { LedgerService, type LedgerTx } from '../ledger/ledger.service.js';
import { PAYMENT_GATEWAY, type PaymentGatewayPort, type PayoutResult } from './payment-gateway.port.js';
import {
  PAYOUT_MAX_ATTEMPTS,
  checkPayoutLimits,
  payoutAttemptKey,
  payoutBackoffMs,
  payoutGate,
  type PayoutGateDecision,
  type PayoutLimitVerdict,
} from './payout-policy.js';

/** Pause flag key — an admin can stop payouts at runtime, never start them. */
export const PAYOUTS_PAUSED_KEY = 'PAYOUTS_PAUSED';

/** Minimal shape of the transaction client used for transactional enqueue. */
export interface PayoutJobTx {
  payoutJob: {
    createMany(args: {
      data: { payoutId: bigint }[];
      skipDuplicates: boolean;
    }): Promise<{ count: number }>;
  };
}

export type PayoutJobOutcome = 'DONE' | 'RETRY' | 'DEAD' | 'PARKED';

/**
 * P0-3 — durable payout queue.
 *
 * The webhook only *records* work here; this service is the only place that
 * talks to the money-moving adapter. A payout therefore survives a request
 * timeout, a process restart and a deploy.
 *
 * Safety invariants:
 *  - One `payout_job` row per payout (`payout_id` unique) — a replayed webhook
 *    cannot create a second transfer's worth of work.
 *  - Claiming is a conditional update (`PENDING` → `PROCESSING`); two workers
 *    can never both win.
 *  - Before the adapter call the payout is marked `reconcileRequired = true`,
 *    so a crash mid-call leaves it visibly ambiguous instead of silently
 *    retryable. Only a definitive PAID/FAILED clears that flag.
 *  - The kill switch and limits are checked here, at execution time.
 */
@Injectable()
export class PayoutQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('PayoutQueue');
  private readonly workerId = `w${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;
  private stopped = false;

  /** Jobs older than this are considered abandoned by a dead process. */
  private readonly staleLockMs = 10 * 60_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly dispatcher: DispatcherService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGatewayPort,
    private readonly ledger: LedgerService,
  ) {}

  // ------------------------------------------------------------- lifecycle

  onModuleInit(): void {
    if (!this.workerEnabled) {
      this.logger.warn('Payout processor disabled (PAYOUT_WORKER_ENABLED=false) — jobs will queue, nothing executes');
      return;
    }
    // Restart safety: release locks held by a process that is gone.
    void this.recoverStale().catch((e: unknown) => this.logger.error(`recoverStale failed: ${String(e)}`));
    this.timer = setInterval(() => void this.tick(), this.intervalMs);
    this.timer.unref?.();
    this.logger.log(`Payout processor started (interval ${this.intervalMs}ms, provider ${this.gateway.name})`);
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private get workerEnabled(): boolean {
    return this.config.get<boolean>('payments.payoutWorkerEnabled') !== false;
  }

  private get intervalMs(): number {
    return this.config.get<number>('payments.payoutWorkerIntervalMs') ?? 5_000;
  }

  private get envEnabled(): boolean {
    return this.config.get<boolean>('payments.payoutsEnabled') === true;
  }

  private get maxPayoutPaise(): bigint {
    return BigInt(this.config.get<string | number>('payments.payoutMaxPaise') ?? 5_000_000);
  }

  private get dailyMaxPaise(): bigint {
    return BigInt(this.config.get<string | number>('payments.payoutDailyMaxPaise') ?? 20_000_000);
  }

  // --------------------------------------------------------------- gating

  /** Runtime admin pause. Missing/invalid config means "not paused". */
  async isPaused(): Promise<boolean> {
    const row = await this.prisma.platformConfig.findUnique({ where: { key: PAYOUTS_PAUSED_KEY } });
    const value = row?.valueJson as { paused?: unknown } | null | undefined;
    return value?.paused === true;
  }

  /** P0-4: env flag + admin pause + provider capability, evaluated together. */
  async gate(): Promise<PayoutGateDecision> {
    return payoutGate({
      envEnabled: this.envEnabled,
      paused: await this.isPaused(),
      providerAvailable: this.gateway.available,
    });
  }

  // -------------------------------------------------------------- enqueue

  /**
   * Record work inside the caller's transaction, so a committed collection can
   * never exist without its payout work item. `skipDuplicates` makes a replayed
   * webhook a no-op instead of a second transfer.
   */
  async enqueueInTransaction(tx: PayoutJobTx, payoutIds: bigint[]): Promise<number> {
    if (payoutIds.length === 0) return 0;
    const { count } = await tx.payoutJob.createMany({
      data: payoutIds.map((payoutId) => ({ payoutId })),
      skipDuplicates: true,
    });
    return count;
  }

  /** Standalone enqueue (admin retry, recovery sweep). */
  async enqueuePayout(payoutId: bigint): Promise<void> {
    await this.prisma.payoutJob.createMany({
      data: [{ payoutId }],
      skipDuplicates: true,
    });
  }

  /**
   * Put a DEAD (or abandoned) job back in the queue. A job that another worker
   * is actively holding is deliberately NOT reset — resetting an in-flight claim
   * would let a second worker send a second transfer for the same payout.
   * Returns false when the job is currently in flight.
   */
  async requeue(payoutId: bigint): Promise<boolean> {
    const staleCutoff = new Date(Date.now() - this.staleLockMs);
    const { count } = await this.prisma.payoutJob.updateMany({
      where: {
        payoutId,
        OR: [
          { status: { in: ['PENDING', 'DEAD'] } },
          { status: 'PROCESSING', lockedAt: { lt: staleCutoff } },
        ],
      },
      data: {
        status: 'PENDING',
        attempts: 0,
        nextAttemptAt: new Date(),
        lastError: null,
        lockedAt: null,
        lockedBy: null,
      },
    });
    return count > 0;
  }

  // ------------------------------------------------------------- recovery

  /**
   * Restart safety: release locks from a dead worker and adopt payouts that
   * predate the queue (PENDING/FAILED rows with no job). PROCESSING payouts are
   * deliberately NOT adopted — they may have reached the provider.
   */
  async recoverStale(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - this.staleLockMs);
    const released = await this.prisma.payoutJob.updateMany({
      where: { status: 'PROCESSING', lockedAt: { lt: cutoff } },
      data: { status: 'PENDING', lockedAt: null, lockedBy: null },
    });

    const adoptable = await this.prisma.payout.findMany({
      where: {
        status: { in: ['PENDING', 'FAILED'] },
        reconcileRequired: false,
        job: { is: null },
      },
      select: { id: true },
      take: 200,
    });
    if (adoptable.length > 0) await this.enqueueInTransactionless(adoptable.map((p) => p.id));

    const adopted = adoptable.length;
    if (released.count > 0 || adopted > 0) {
      this.logger.warn(`recovered: ${released.count} stale lock(s) released, ${adopted} orphan payout(s) adopted`);
    }
    return released.count + adopted;
  }

  private async enqueueInTransactionless(payoutIds: bigint[]): Promise<void> {
    await this.prisma.payoutJob.createMany({
      data: payoutIds.map((payoutId) => ({ payoutId })),
      skipDuplicates: true,
    });
  }

  // ------------------------------------------------------------- processor

  /** One processing pass. Safe to call concurrently: claiming is atomic. */
  async tick(limit = 10): Promise<{ claimed: number; done: number; retry: number; dead: number; parked: number }> {
    if (this.ticking || this.stopped) return { claimed: 0, done: 0, retry: 0, dead: 0, parked: 0 };
    this.ticking = true;
    const stats = { claimed: 0, done: 0, retry: 0, dead: 0, parked: 0 };
    try {
      // Nothing can move while the switch is off — work stays queued.
      if ((await this.gate()) !== 'RUN') return stats;

      const claimed = await this.claim(limit);
      stats.claimed = claimed.length;
      for (const jobId of claimed) {
        const outcome = await this.executeOne(jobId);
        if (outcome === 'DONE') stats.done += 1;
        else if (outcome === 'RETRY') stats.retry += 1;
        else if (outcome === 'DEAD') stats.dead += 1;
        else stats.parked += 1;
      }
      return stats;
    } finally {
      this.ticking = false;
    }
  }

  /** Conditional claim: only the worker whose update matches one row proceeds. */
  private async claim(limit: number): Promise<bigint[]> {
    const now = new Date();
    const candidates = await this.prisma.payoutJob.findMany({
      where: { status: 'PENDING', nextAttemptAt: { lte: now } },
      orderBy: { id: 'asc' },
      take: limit,
      select: { id: true },
    });
    const claimed: bigint[] = [];
    for (const { id } of candidates) {
      const won = await this.prisma.payoutJob.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: 'PROCESSING', lockedAt: new Date(), lockedBy: this.workerId },
      });
      if (won.count === 1) claimed.push(id);
    }
    return claimed;
  }

  // -------------------------------------------------------------- executor

  async executeOne(jobId: bigint): Promise<PayoutJobOutcome> {
    const job = await this.prisma.payoutJob.findUnique({
      where: { id: jobId },
      include: {
        payout: {
          include: { earning: { select: { publicId: true } } },
        },
      },
    });
    if (!job) return 'PARKED';
    const payout = job.payout;

    // Already terminal at the payout level → close the job, never re-send.
    if (payout.status === 'PAID' || payout.status === 'REVERSED') {
      await this.finishJob(job.id, 'DONE', null);
      return 'DONE';
    }

    // P0-1: an unresolved earlier attempt must be reconciled, never retried.
    if (payout.reconcileRequired) {
      await this.finishJob(
        job.id,
        'DEAD',
        'Reconciliation required — a previous provider call has an unknown outcome',
      );
      return 'DEAD';
    }

    // P0-4: kill switch — park (do not fail) anything not yet submitted.
    const gate = await this.gate();
    if (gate !== 'RUN') {
      await this.release(job.id, gate === 'PROVIDER_OFF' ? 'Provider not configured' : 'Payouts paused');
      return 'PARKED';
    }

    // P0-4: limits, reserved under a row lock so concurrent payouts cannot
    // overshoot the daily cap.
    const limit = await this.reserveDailyLimit(payout.amountPaise);
    if (!limit.ok) {
      await this.finishJob(job.id, 'DEAD', limit.reason);
      await this.audit('PAYOUT_BLOCKED_LIMIT', payout.publicId, {
        code: limit.code,
        amountPaise: payout.amountPaise.toString(),
      });
      return 'DEAD';
    }

    const attemptNo = payout.attempts + 1;
    // Key for this submission, persisted before the call: a crash mid-attempt
    // re-reads exactly this value, so the provider sees one transfer.
    const attemptKey = payoutAttemptKey(payout.publicId, attemptNo);
    // Mark the intent BEFORE the call: if this process dies now, the payout is
    // visibly ambiguous rather than silently retryable.
    await this.prisma.payout.update({
      where: { id: payout.id },
      data: {
        status: 'PROCESSING',
        attempts: attemptNo,
        initiatedAt: new Date(),
        provider: this.gateway.name,
        idempotencyKey: attemptKey,
        reconcileRequired: true,
        lastCheckedAt: new Date(),
      },
    });
    await this.prisma.payoutAttempt.create({
      data: { payoutId: payout.id, attemptNo, status: 'PROCESSING' },
    });

    let result: PayoutResult;
    try {
      result = await this.gateway.createPayout({
        payoutPublicId: payout.publicId,
        amountPaise: payout.amountPaise,
        currency: 'INR',
        recipientRef: payout.recipientRef ?? `mock:${payout.workerProfileId}`,
        description: `SWON payout ${payout.publicId}`,
        idempotencyKey: attemptKey,
      });
    } catch (e) {
      // A thrown call is an ambiguous outcome: the provider may have accepted it.
      const message = (e as Error).message.slice(0, 255);
      await this.prisma.payoutAttempt.update({
        where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
        data: { status: 'AMBIGUOUS', errorMessage: message },
      });
      await this.finishJob(job.id, 'DEAD', `Provider call threw: ${message}`);
      await this.audit('PAYOUT_AMBIGUOUS', payout.publicId, { attemptNo, message });
      return 'DEAD';
    }

    if (result.status === 'PAID') {
      const paidAt = new Date();
      await this.prisma.$transaction(async (tx) => {
        await tx.payout.update({
          where: { id: payout.id },
          data: {
            status: 'PAID',
            providerTransferId: result.providerTransferId ?? null,
            paidAt,
            failureReason: null,
            reconcileRequired: false,
            lastCheckedAt: paidAt,
          },
        });
        await tx.payoutAttempt.update({
          where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
          data: { status: 'PAID', providerRef: result.providerTransferId ?? null },
        });
        await tx.earning.updateMany({
          where: { id: payout.earningId, status: { in: ['PROCESSING', 'APPROVED'] } },
          data: { status: 'PAID', paidAt },
        });
        // Phase 2: the payable leaves the books only once the provider confirms.
        await this.ledger.postInTransaction(tx as unknown as LedgerTx, {
          eventKey: eventKeys.payoutPaid(payout.publicId),
          eventType: EVENT.PAYOUT_PAID,
          referenceType: 'PAYOUT',
          referencePublicId: payout.publicId,
          occurredAt: paidAt,
          metadata: {
            attemptNo,
            providerTransferId: result.providerTransferId ?? null,
            provider: this.gateway.name,
          },
          legs: payoutPaidLegs({ netPaise: payout.amountPaise }),
        });
      });
      await this.finishJob(job.id, 'DONE', null);
      await this.audit('PAYOUT_PAID', payout.publicId, {
        amountPaise: payout.amountPaise.toString(),
        providerTransferId: result.providerTransferId ?? null,
      });
      await this.notifyWorker(payout.workerProfileId, payout.publicId, 'PAID');
      return 'DONE';
    }

    if (result.status === 'FAILED') {
      // Definitive: the provider moved nothing, so the flag can be cleared.
      await this.prisma.$transaction([
        this.prisma.payout.update({
          where: { id: payout.id },
          data: {
            status: 'FAILED',
            failureReason: (result.reason ?? 'Provider declined').slice(0, 255),
            reconcileRequired: false,
            lastCheckedAt: new Date(),
          },
        }),
        this.prisma.payoutAttempt.update({
          where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
          data: {
            status: 'FAILED',
            errorCode: result.errorCode ?? null,
            errorMessage: (result.reason ?? null)?.slice(0, 255) ?? null,
          },
        }),
      ]);
      await this.audit('PAYOUT_FAILED', payout.publicId, { reason: result.reason ?? null });
      await this.notifyWorker(payout.workerProfileId, payout.publicId, 'FAILED');
      return this.retryOrBury(job, attemptNo, result.reason ?? 'Provider declined');
    }

    // PROCESSING: ambiguous. Never retry automatically — a human (or a provider
    // status lookup) must resolve whether the money moved.
    await this.prisma.payoutAttempt.update({
      where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
      data: {
        status: 'AMBIGUOUS',
        errorCode: result.errorCode ?? null,
        errorMessage: (result.reason ?? null)?.slice(0, 255) ?? null,
      },
    });
    await this.prisma.payout.update({
      where: { id: payout.id },
      data: {
        status: 'PROCESSING',
        failureReason: (result.reason ?? 'Awaiting provider confirmation').slice(0, 255),
        reconcileRequired: true,
      },
    });
    await this.finishJob(job.id, 'DEAD', 'Ambiguous provider outcome — reconcile before retrying');
    await this.audit('PAYOUT_AMBIGUOUS', payout.publicId, { attemptNo, reason: result.reason ?? null });
    return 'DEAD';
  }

  private async retryOrBury(
    job: { id: bigint; attempts: number },
    attemptNo: number,
    reason: string,
  ): Promise<PayoutJobOutcome> {
    // The budget is counted on the JOB so an admin re-queue (which resets it)
    // grants a fresh set of attempts. `attemptNo` stays monotonic because it also
    // names the attempt row and the provider key for this submission.
    const spent = job.attempts + 1;
    if (spent >= PAYOUT_MAX_ATTEMPTS) {
      await this.finishJob(job.id, 'DEAD', `Gave up after ${spent} attempts: ${reason}`);
      await this.audit('PAYOUT_ABANDONED', String(job.id), { attempts: spent, reason, attemptNo });
      return 'DEAD';
    }
    await this.prisma.payoutJob.update({
      where: { id: job.id },
      data: {
        status: 'PENDING',
        attempts: spent,
        nextAttemptAt: new Date(Date.now() + payoutBackoffMs(spent)),
        lastError: reason.slice(0, 255),
        lockedAt: null,
        lockedBy: null,
      },
    });
    return 'RETRY';
  }

  // ---------------------------------------------------------------- limits

  /**
   * P0-4: reserve today's amount under `SELECT … FOR UPDATE`, so two concurrent
   * payouts serialize and the daily cap holds. A reservation is intentionally
   * not released on failure — the cap is a safety ceiling, not a budget.
   */
  async reserveDailyLimit(amountPaise: bigint): Promise<PayoutLimitVerdict> {
    const day = todayIst();
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`INSERT INTO payout_day_total (day, total_paise, updated_at)
        VALUES (${day}, 0, NOW(3)) ON DUPLICATE KEY UPDATE day = day`;
      const rows = await tx.$queryRaw<Array<{ total_paise: bigint }>>`
        SELECT total_paise FROM payout_day_total WHERE day = ${day} FOR UPDATE`;
      const dayTotal = rows[0]?.total_paise ?? 0n;
      const verdict = checkPayoutLimits({
        amountPaise,
        dayTotalPaise: dayTotal,
        maxPayoutPaise: this.maxPayoutPaise,
        dailyMaxPaise: this.dailyMaxPaise,
      });
      if (!verdict.ok) return verdict;
      await tx.$executeRaw`UPDATE payout_day_total SET total_paise = total_paise + ${amountPaise}, updated_at = NOW(3)
        WHERE day = ${day}`;
      return verdict;
    });
  }

  // ------------------------------------------------------------ reconciliation

  /**
   * P0-1: resolve an ambiguous payout by asking the provider, then either close
   * it as PAID or clear the flag so a safe retry can be offered. Returns the
   * action taken so the admin endpoint can report it.
   */
  async reconcile(payoutPublicId: string): Promise<'PAID' | 'RETRYABLE' | 'UNSUPPORTED' | 'STILL_UNKNOWN'> {
    const payout = await this.prisma.payout.findUnique({ where: { publicId: payoutPublicId } });
    if (!payout) return 'STILL_UNKNOWN';
    if (payout.status === 'PAID') return 'PAID';
    if (typeof this.gateway.lookupPayout !== 'function') return 'UNSUPPORTED';

    const key = payout.idempotencyKey;
    const found = await this.gateway.lookupPayout({ idempotencyKey: key, payoutPublicId: payout.publicId });
    await this.prisma.payout.update({
      where: { id: payout.id },
      data: { lastCheckedAt: new Date() },
    });

    if (!found) {
      // Provider has no record ⇒ nothing moved. Safe to re-attempt.
      await this.prisma.payout.update({
        where: { id: payout.id },
        data: { reconcileRequired: false, status: 'PENDING' },
      });
      await this.requeue(payout.id);
      await this.audit('PAYOUT_RECONCILED_ABSENT', payout.publicId, { idempotencyKey: key });
      return 'RETRYABLE';
    }

    if (found.status === 'PAID') {
      const paidAt = new Date();
      await this.prisma.$transaction(async (tx) => {
        await tx.payout.update({
          where: { id: payout.id },
          data: {
            status: 'PAID',
            providerTransferId: found.providerTransferId ?? null,
            paidAt,
            reconcileRequired: false,
          },
        });
        await tx.earning.updateMany({
          where: { id: payout.earningId, status: { in: ['PROCESSING', 'APPROVED'] } },
          data: { status: 'PAID', paidAt },
        });
        await tx.payoutJob.updateMany({ where: { payoutId: payout.id }, data: { status: 'DONE' } });
        // Same posting as the normal path: reconciliation is not a different fact.
        await this.ledger.postInTransaction(tx as unknown as LedgerTx, {
          eventKey: eventKeys.payoutPaid(payout.publicId),
          eventType: EVENT.PAYOUT_PAID,
          referenceType: 'PAYOUT',
          referencePublicId: payout.publicId,
          occurredAt: paidAt,
          metadata: { reconciled: true, providerTransferId: found.providerTransferId ?? null },
          legs: payoutPaidLegs({ netPaise: payout.amountPaise }),
        });
      });
      await this.audit('PAYOUT_RECONCILED_PAID', payout.publicId, {
        providerTransferId: found.providerTransferId ?? null,
      });
      return 'PAID';
    }

    if (found.status === 'FAILED') {
      await this.prisma.payout.update({
        where: { id: payout.id },
        data: { status: 'FAILED', reconcileRequired: false, failureReason: found.reason ?? null },
      });
      await this.audit('PAYOUT_RECONCILED_FAILED', payout.publicId, { reason: found.reason ?? null });
      return 'RETRYABLE';
    }

    return 'STILL_UNKNOWN';
  }

  // ---------------------------------------------------------------- helpers

  private async release(jobId: bigint, reason: string): Promise<void> {
    await this.prisma.payoutJob.update({
      where: { id: jobId },
      data: {
        status: 'PENDING',
        lockedAt: null,
        lockedBy: null,
        lastError: reason.slice(0, 255),
      },
    });
  }

  private async finishJob(jobId: bigint, status: 'DONE' | 'DEAD', error: string | null): Promise<void> {
    await this.prisma.payoutJob.update({
      where: { id: jobId },
      data: {
        status,
        lastError: error ? error.slice(0, 255) : null,
        lockedAt: null,
        lockedBy: null,
      },
    });
  }

  private async audit(action: string, entityPublicId: string, after: Record<string, unknown>): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorRole: 'SYSTEM',
        action,
        entityType: 'PAYOUT',
        entityPublicId,
        afterJson: after as never,
      },
    });
  }

  private async notifyWorker(workerProfileId: bigint, payoutPublicId: string, state: 'PAID' | 'FAILED') {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerProfileId },
      select: { accountId: true },
    });
    if (!worker) return;
    await this.dispatcher.enqueue({
      eventKey: 'PAYMENT_RECORDED',
      recipientAccountIds: [worker.accountId],
      contextType: 'EARNING',
      contextPublicId: payoutPublicId,
      args: { state },
    });
  }

  /** Admin visibility: work that is queued, retrying or abandoned. */
  async listJobs(status?: string, limit = 50) {
    const rows = await this.prisma.payoutJob.findMany({
      where: status ? { status } : { status: { in: ['PENDING', 'PROCESSING', 'DEAD'] } },
      orderBy: { updatedAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 100),
      include: { payout: { select: { publicId: true, status: true, amountPaise: true, workerProfileId: true } } },
    });
    return rows.map((j) => ({
      publicId: j.publicId,
      status: j.status,
      attempts: j.attempts,
      nextAttemptAt: j.nextAttemptAt.toISOString(),
      lastError: j.lastError,
      payoutPublicId: j.payout.publicId,
      payoutStatus: j.payout.status,
      amountPaise: Number(j.payout.amountPaise),
    }));
  }
}
