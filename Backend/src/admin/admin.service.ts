import { Injectable } from '@nestjs/common';
import type { RoleChangeDecisionInput } from '@workbridge/contracts';

import { ApiError } from '../common/api-error.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { releaseTarget } from '../complaints/complaints.domain.js';
import { WEIGHTS, WEIGHTS_VERSION } from '../matching/matching.domain.js';
import { parseCommissionPolicy } from '../payments/commission.js';
import { Phase1PaymentsService } from '../payments/phase1-payments.service.js';
import { PAYOUTS_PAUSED_KEY, PayoutQueueService } from '../payments/payout-queue.service.js';

/**
 * Admin oversight service (§14 rows 14–16): dashboard counters, the
 * append-only audit trail, account search + sanctions (M6 warn/suspend/ban
 * with C2 session revocation), jobs moderation (hide/restore, non-destructive),
 * payments oversight (payout queue, holds, audited manual release P9), and
 * platform_config read/write. Complaints/KYC decisions stay in their own
 * modules — this service only does oversight + moderation.
 */

interface Caller {
  accountId: bigint;
  role: 'worker' | 'employer' | 'admin' | null;
}

export type SanctionInput = { type: 'WARN' | 'SUSPEND' | 'BAN'; reason: string };

const OPEN_COMPLAINT = ['OPEN', 'UNDER_REVIEW', 'WAITING_ON_PARTY'];

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dispatcher: DispatcherService,
    private readonly phase1: Phase1PaymentsService,
    private readonly payoutQueue: PayoutQueueService,
  ) {}

  // ------------------------------------------------------------------ stats
  async stats() {
    const [
      accounts,
      workers,
      employers,
      suspended,
      openJobs,
      hiddenJobs,
      openComplaints,
      pendingKyc,
      unpaidEarnings,
      heldEarnings,
    ] = await Promise.all([
      this.prisma.account.count(),
      this.prisma.account.count({ where: { role: 'worker' } }),
      this.prisma.account.count({ where: { role: 'employer' } }),
      this.prisma.account.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.job.count({ where: { status: { in: ['OPEN', 'HIRING'] }, hiddenAt: null } }),
      this.prisma.job.count({ where: { hiddenAt: { not: null } } }),
      this.prisma.complaint.count({ where: { status: { in: OPEN_COMPLAINT } } }),
      this.prisma.kycSubmission.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
      this.prisma.earning.count({ where: { status: 'APPROVED' } }),
      this.prisma.earning.count({ where: { status: 'ON_HOLD' } }),
    ]);
    return {
      accounts,
      workers,
      employers,
      suspended,
      openJobs,
      hiddenJobs,
      openComplaints,
      pendingKyc,
      unpaidEarnings,
      heldEarnings,
    };
  }

  // ------------------------------------------------------------------ audit
  async auditList(q: { limit?: string; offset?: string; action?: string; entityType?: string; entityPublicId?: string }) {
    const take = Math.min(Math.max(Number(q.limit ?? 50) || 50, 1), 100);
    const skip = Math.max(Number(q.offset ?? 0) || 0, 0);
    const where = {
      ...(q.action ? { action: { equals: q.action } } : {}),
      ...(q.entityType ? { entityType: { equals: q.entityType } } : {}),
      ...(q.entityPublicId ? { entityPublicId: { equals: q.entityPublicId } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { at: 'desc' },
        skip,
        take,
        include: { actor: { select: { publicId: true, role: true, phone: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      data: rows.map((r) => ({
        id: r.id.toString(),
        at: r.at.toISOString(),
        action: r.action,
        entityType: r.entityType,
        entityPublicId: r.entityPublicId,
        actorRole: r.actorRole,
        actor: r.actor ? { publicId: r.actor.publicId, role: r.actor.role, phone: r.actor.phone } : null,
        requestId: r.requestId,
        beforeJson: r.beforeJson ?? null,
        afterJson: r.afterJson ?? null,
      })),
      meta: { count: total, limit: take, offset: skip },
    };
  }

  // ---------------------------------------------------------------- accounts
  async searchAccounts(query?: string, status?: string, role?: string) {
    const q = (query ?? '').trim();
    const rows = await this.prisma.account.findMany({
      where: {
        ...(q ? { OR: [{ phone: { contains: q } }, { publicId: { startsWith: q } }] } : {}),
        ...(status ? { status } : {}),
        ...(role ? { role } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
      include: {
        workerProfile: { select: { fullName: true } },
        employerProfile: { select: { orgName: true, contactName: true } },
        sanctions: { where: { liftedAt: null }, select: { id: true, type: true, reason: true, createdAt: true } },
      },
    });
    return rows.map((a) => ({
      publicId: a.publicId,
      phone: a.phone,
      role: a.role,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
      lastLoginAt: a.lastLoginAt?.toISOString() ?? null,
      name: a.workerProfile?.fullName ?? a.employerProfile?.orgName ?? a.employerProfile?.contactName ?? null,
      activeSanctions: a.sanctions.map((s) => ({
        type: s.type,
        reason: s.reason,
        createdAt: s.createdAt.toISOString(),
      })),
    }));
  }

  async accountDetail(publicId: string) {
    const account = await this.prisma.account.findUnique({
      where: { publicId },
      include: {
        workerProfile: { select: { publicId: true, fullName: true, city: true } },
        employerProfile: { select: { publicId: true, orgName: true, contactName: true, city: true } },
      },
    });
    if (!account) throw new ApiError('NOT_FOUND', 'Account not found');
    const [sanctions, activeSessions, recentAudit] = await Promise.all([
      this.prisma.sanction.findMany({
        where: { accountId: account.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.session.count({ where: { accountId: account.id, revokedAt: null } }),
      this.prisma.auditLog.findMany({
        where: { entityPublicId: publicId },
        orderBy: { at: 'desc' },
        take: 10,
      }),
    ]);
    return {
      publicId: account.publicId,
      phone: account.phone,
      role: account.role,
      status: account.status,
      createdAt: account.createdAt.toISOString(),
      lastLoginAt: account.lastLoginAt?.toISOString() ?? null,
      phoneVerifiedAt: account.phoneVerifiedAt?.toISOString() ?? null,
      name: account.workerProfile?.fullName ?? account.employerProfile?.orgName ?? null,
      activeSessions,
      sanctions: sanctions.map((s) => ({
        type: s.type,
        reason: s.reason,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt?.toISOString() ?? null,
        liftedAt: s.liftedAt?.toISOString() ?? null,
        createdAt: s.createdAt.toISOString(),
      })),
      recentAudit: recentAudit.map((a) => ({
        at: a.at.toISOString(),
        action: a.action,
        entityType: a.entityType,
      })),
    };
  }

  /** M6 direct sanctions (warn/suspend/ban) with C2 session revocation. */
  async sanction(caller: Caller, publicId: string, input: SanctionInput) {
    if (!['WARN', 'SUSPEND', 'BAN'].includes(input.type)) {
      throw new ApiError('VALIDATION_FAILED', 'Sanction type must be WARN, SUSPEND or BAN');
    }
    const reason = (input.reason ?? '').trim();
    if (reason.length < 10) {
      throw new ApiError('VALIDATION_FAILED', 'A reason of at least 10 characters is required');
    }
    const target = await this.prisma.account.findUnique({
      where: { publicId },
      select: { id: true, status: true, role: true },
    });
    if (!target) throw new ApiError('NOT_FOUND', 'Account not found');
    if (target.id === caller.accountId) {
      throw new ApiError('FORBIDDEN', 'You cannot sanction your own account');
    }
    if (target.role === 'admin') {
      throw new ApiError('FORBIDDEN', 'Admin accounts cannot be sanctioned from this console');
    }

    const suspends = input.type === 'SUSPEND' || input.type === 'BAN';
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.sanction.create({
        data: {
          accountId: target.id,
          type: input.type,
          reason,
          issuedByAccountId: caller.accountId,
        },
      });
      let status = target.status;
      if (suspends && target.status !== 'SUSPENDED') {
        status = 'SUSPENDED';
        await tx.account.update({ where: { id: target.id }, data: { status } });
        await tx.session.updateMany({
          where: { accountId: target.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      await tx.auditLog.create({
        data: {
          actorAccountId: caller.accountId,
          actorRole: 'ADMIN',
          action: 'ACCOUNT_SANCTIONED',
          entityType: 'ACCOUNT',
          entityPublicId: publicId,
          beforeJson: { status: target.status },
          afterJson: { status, sanctionType: input.type },
        },
      });
      return { status };
    });

    if (suspends) {
      await this.dispatcher.enqueue({
        eventKey: 'ACCOUNT_SUSPENDED',
        recipientAccountIds: [target.id],
        contextType: 'ACCOUNT',
        args: { reason },
      });
    }
    return { publicId, status: result.status, sanction: { type: input.type, reason } };
  }

  // -------------------------------------------------------- account reset
  /**
   * "Delete user" for the admin console: a safe reset, not a physical row
   * delete. History rows stay intact (FKs are RESTRICT), sessions are revoked
   * and the phone is tombstoned so the number is free for a fresh sign-up.
   */
  async resetAccount(caller: Caller, publicId: string) {
    const target = await this.prisma.account.findUnique({
      where: { publicId },
      select: { id: true, phone: true, role: true, status: true },
    });
    if (!target) throw new ApiError('NOT_FOUND', 'Account not found');
    if (target.id === caller.accountId) {
      throw new ApiError('FORBIDDEN', 'You cannot delete your own account');
    }
    if (target.role === 'admin') {
      throw new ApiError('FORBIDDEN', 'Admin accounts cannot be deleted from this console');
    }

    const tombstone = `deleted+${publicId}@swon.invalid`;
    if (target.status === 'CLOSED' && target.phone === tombstone) {
      return { publicId, phoneReleased: true, alreadyDeleted: true };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.session.updateMany({
        where: { accountId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.pushToken.deleteMany({ where: { accountId: target.id } });
      await tx.account.update({
        where: { id: target.id },
        data: { status: 'CLOSED', closedAt: new Date(), phone: tombstone },
      });
      await tx.auditLog.create({
        data: {
          actorAccountId: caller.accountId,
          actorRole: 'ADMIN',
          action: 'ACCOUNT_DELETED',
          entityType: 'ACCOUNT',
          entityPublicId: publicId,
          beforeJson: { status: target.status, role: target.role },
          afterJson: { status: 'CLOSED', phoneReleased: true },
        },
      });
    });

    return { publicId, phoneReleased: true, alreadyDeleted: false };
  }

  // -------------------------------------------------------- jobs moderation
  async jobsList(q: { status?: string; hidden?: string; query?: string }) {
    const text = (q.query ?? '').trim();
    const rows = await this.prisma.job.findMany({
      where: {
        ...(q.status ? { status: q.status } : {}),
        ...(q.hidden === 'true' ? { hiddenAt: { not: null } } : {}),
        ...(q.hidden === 'false' ? { hiddenAt: null } : {}),
        ...(text ? { OR: [{ title: { contains: text } }, { city: { contains: text } }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { employer: { select: { orgName: true, contactName: true } } },
    });
    return rows.map((j) => ({
      publicId: j.publicId,
      title: j.title,
      city: j.city,
      status: j.status,
      headcountRequired: j.headcountRequired,
      hiredCount: j.hiredCount,
      applicationCount: j.applicationCount,
      payAmountPaise: j.payAmountPaise.toString(),
      payType: j.payType,
      employerName: j.employer.orgName || j.employer.contactName,
      hiddenAt: j.hiddenAt?.toISOString() ?? null,
      hiddenReason: j.hiddenReason,
      startsOn: j.startsOn.toISOString().slice(0, 10),
      createdAt: j.createdAt.toISOString(),
    }));
  }

  async hideJob(caller: Caller, publicId: string, reason: string) {
    const clean = (reason ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A hide reason is required');
    const job = await this.prisma.job.findUnique({ where: { publicId }, select: { id: true, hiddenAt: true } });
    if (!job) throw new ApiError('NOT_FOUND', 'Job not found');
    if (job.hiddenAt) throw new ApiError('STATE_INVALID', 'Job is already hidden');

    await this.prisma.$transaction([
      this.prisma.job.update({ where: { id: job.id }, data: { hiddenAt: new Date(), hiddenReason: clean } }),
      this.prisma.auditLog.create({
        data: {
          actorAccountId: caller.accountId,
          actorRole: 'ADMIN',
          action: 'JOB_HIDDEN',
          entityType: 'JOB',
          entityPublicId: publicId,
          afterJson: { hidden: true, reason: clean },
        },
      }),
    ]);
    return { publicId, hidden: true };
  }

  async restoreJob(caller: Caller, publicId: string) {
    const job = await this.prisma.job.findUnique({ where: { publicId }, select: { id: true, hiddenAt: true } });
    if (!job) throw new ApiError('NOT_FOUND', 'Job not found');
    if (!job.hiddenAt) throw new ApiError('STATE_INVALID', 'Job is not hidden');

    await this.prisma.$transaction([
      this.prisma.job.update({ where: { id: job.id }, data: { hiddenAt: null, hiddenReason: null } }),
      this.prisma.auditLog.create({
        data: {
          actorAccountId: caller.accountId,
          actorRole: 'ADMIN',
          action: 'JOB_RESTORED',
          entityType: 'JOB',
          entityPublicId: publicId,
          beforeJson: { hidden: true },
          afterJson: { hidden: false },
        },
      }),
    ]);
    return { publicId, hidden: false };
  }

  // ---------------------------------------------------------------- payments
  async paymentsOverview() {
    const earningInclude = {
      job: { select: { publicId: true, title: true } },
      worker: { select: { fullName: true, accountId: true } },
      holdComplaint: { select: { publicId: true, type: true, status: true } },
    } as const;
    const [awaiting, held, transactions, collectionAgg, payoutGroups, refundAgg, allocationAgg] = await Promise.all([
      this.prisma.earning.findMany({
        where: { status: 'APPROVED' },
        orderBy: { approvedAt: 'desc' },
        take: 50,
        include: earningInclude,
      }),
      this.prisma.earning.findMany({
        where: { status: 'ON_HOLD' },
        orderBy: { updatedAt: 'desc' },
        take: 50,
        include: earningInclude,
      }),
      this.prisma.paymentTransaction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { earnings: { include: { earning: { select: { publicId: true, status: true } } } } },
      }),
      this.prisma.paymentTransaction.aggregate({
        where: { kind: 'COLLECTION', status: 'PAID' },
        _sum: { amountPaise: true, commissionPaise: true },
        _count: { _all: true },
      }),
      this.prisma.payout.groupBy({ by: ['status'], _sum: { amountPaise: true }, _count: { _all: true } }),
      this.prisma.paymentRefund.aggregate({
        where: { status: 'SUCCEEDED' },
        _sum: { amountPaise: true },
        _count: { _all: true },
      }),
      this.prisma.paymentEarning.aggregate({
        where: { txn: { kind: 'COLLECTION', status: 'PAID' } },
        _sum: { netPaise: true },
      }),
    ]);
    const byStatus = new Map(
      payoutGroups.map((g) => [g.status, { count: g._count._all, amount: g._sum.amountPaise ?? 0n }]),
    );
    const payoutTotal = (states: string[]) =>
      states.reduce((acc, s) => acc + (byStatus.get(s)?.amount ?? 0n), 0n);
    const collected = collectionAgg._sum.amountPaise ?? 0n;
    const commission = collectionAgg._sum.commissionPaise ?? 0n;
    const earningDto = (e: (typeof awaiting)[number]) => ({
      publicId: e.publicId,
      amountPaise: e.amountPaise.toString(),
      status: e.status,
      job: e.job,
      workerFullName: e.worker.fullName,
      holdComplaint: 'holdComplaint' in e ? ((e as { holdComplaint?: { publicId: string; type: string; status: string } | null }).holdComplaint ?? null) : null,
      approvedAt: e.approvedAt?.toISOString() ?? null,
      updatedAt: e.updatedAt.toISOString(),
    });
    return {
      metrics: {
        collectionsCount: collectionAgg._count._all,
        collectedPaise: collected.toString(),
        commissionPaise: commission.toString(),
        workerAllocationsPaise: (collected - commission).toString(),
        outstandingPayoutsPaise: (payoutTotal(['PENDING']) + payoutTotal(['PROCESSING'])).toString(),
        paidPayoutsPaise: payoutTotal(['PAID']).toString(),
        failedPayoutsPaise: payoutTotal(['FAILED']).toString(),
        refundedPaise: (refundAgg._sum.amountPaise ?? 0n).toString(),
        refundsCount: refundAgg._count._all,
        payoutCounts: Object.fromEntries([...byStatus.entries()].map(([k, v]) => [k, v.count])),
        // Reconciliation: collected gross − commission must equal Σ allocation net.
        reconciliationDifferencePaise: (
          collected - commission - (allocationAgg._sum.netPaise ?? 0n)
        ).toString(),
      },
      awaitingPayment: awaiting.map(earningDto),
      onHold: held.map(earningDto),
      recentTransactions: transactions.map((t) => ({
        publicId: t.publicId,
        status: t.status,
        amountPaise: t.amountPaise.toString(),
        reference: t.reference,
        paidAt: t.paidAt?.toISOString() ?? null,
        createdAt: t.createdAt.toISOString(),
        earnings: t.earnings.map((pe) => ({ earningPublicId: pe.earning.publicId, status: pe.earning.status })),
      })),
    };
  }

  /** P9 manual release: audited, requires a reason, notifies the worker. */
  async releaseHold(caller: Caller, earningPublicId: string, reason: string) {
    const clean = (reason ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A release reason is required');
    const earning = await this.prisma.earning.findUnique({
      where: { publicId: earningPublicId },
      select: { id: true, status: true, workerProfileId: true },
    });
    if (!earning) throw new ApiError('NOT_FOUND', 'Earning not found');
    if (earning.status !== 'ON_HOLD') {
      throw new ApiError('STATE_INVALID', 'Only ON_HOLD earnings can be released');
    }
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: earning.workerProfileId },
      select: { accountId: true },
    });
    const target = releaseTarget(); // 'APPROVED'
    await this.prisma.$transaction([
      this.prisma.earning.update({
        where: { id: earning.id },
        data: { status: target, holdComplaintId: null },
      }),
      this.prisma.auditLog.create({
        data: {
          actorAccountId: caller.accountId,
          actorRole: 'ADMIN',
          action: 'HOLD_RELEASED',
          entityType: 'EARNING',
          entityPublicId: earningPublicId,
          beforeJson: { status: 'ON_HOLD' },
          afterJson: { status: target, reason: clean },
        },
      }),
    ]);
    if (worker) {
      await this.dispatcher.enqueue({
        eventKey: 'PAYMENT_APPROVED',
        recipientAccountIds: [worker.accountId],
        contextType: 'EARNING',
        contextPublicId: earningPublicId,
        args: {},
      });
    }
    return { publicId: earningPublicId, status: target };
  }

  // ------------------------------------------------------------------ config
  async configList() {
    const rows = await this.prisma.platformConfig.findMany({ orderBy: { key: 'asc' } });
    return {
      flags: rows.map((r) => ({
        key: r.key,
        valueJson: r.valueJson,
        scope: r.scope,
        version: r.version,
        updatedAt: r.updatedAt.toISOString(),
      })),
      matchWeights: { version: WEIGHTS_VERSION, weights: WEIGHTS },
    };
  }

  async configSet(caller: Caller, key: string, value: unknown) {
    if (!/^[A-Z][A-Z0-9_]{1,59}$/.test(key)) {
      throw new ApiError('VALIDATION_FAILED', 'Keys are UPPER_SNAKE_CASE, 2–60 chars');
    }
    if (value === undefined) throw new ApiError('VALIDATION_FAILED', 'A JSON value is required');
    if (key === 'MATCH_WEIGHTS') {
      const w = value as Record<string, unknown>;
      const nums = Object.values(w).map((v) => Number(v));
      const sum = nums.reduce((a, b) => a + b, 0);
      if (nums.length === 0 || nums.some((n) => !Number.isFinite(n)) || Math.abs(sum - 100) > 1) {
        throw new ApiError('VALIDATION_FAILED', 'Match weights must be numeric percentages summing to 100');
      }
    }
    if (key === 'PAYMENT_COMMISSION_POLICY') {
      const policy = parseCommissionPolicy(value);
      // Phase 1 keeps only the current policy, so a future-dated change would
      // lose the active rate. Require it to be effective now (5-min skew).
      if (Date.parse(policy.effectiveFrom) > Date.now() + 5 * 60_000) {
        throw new ApiError('VALIDATION_FAILED', 'effectiveFrom must be now or in the past (Phase 1)');
      }
    }
    const existing = await this.prisma.platformConfig.findUnique({ where: { key } });
    // Saving the form without editing anything used to bump version and write a
    // before/after audit row that was identical on both sides.
    if (existing && JSON.stringify(existing.valueJson) === JSON.stringify(value ?? null)) {
      return {
        key: existing.key,
        valueJson: existing.valueJson,
        version: existing.version,
        updatedAt: existing.updatedAt.toISOString(),
      };
    }
    const row = await this.prisma.platformConfig.upsert({
      where: { key },
      create: {
        key,
        valueJson: (value ?? null) as never,
        version: 1,
        updatedByAccountId: caller.accountId,
      },
      update: {
        valueJson: (value ?? null) as never,
        version: { increment: 1 },
        updatedByAccountId: caller.accountId,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: caller.accountId,
        actorRole: 'ADMIN',
        action: 'PLATFORM_CONFIG_UPDATED',
        entityType: 'CONFIG',
        entityPublicId: key,
        beforeJson: (existing ? { value: existing.valueJson, version: existing.version } : null) as never,
        afterJson: { value: row.valueJson, version: row.version },
      },
    });
    return { key: row.key, valueJson: row.valueJson, version: row.version, updatedAt: row.updatedAt.toISOString() };
  }

  // ------------------------------------------------- Phase 1 payment oversight

  private listWindow(q: { limit?: number; offset?: number }): { take: number; skip: number } {
    const take = Math.min(Math.max(Number(q.limit ?? 50) || 50, 1), 100);
    const skip = Math.max(Number(q.offset ?? 0) || 0, 0);
    return { take, skip };
  }

  async paymentsOrders(q: {
    limit?: number;
    offset?: number;
    status?: string;
    jobPublicId?: string;
    reference?: string;
    from?: string;
    to?: string;
  }) {
    const { take, skip } = this.listWindow(q);
    const where: Record<string, unknown> = { kind: 'COLLECTION' };
    if (q.status) where.status = { in: q.status.split(',').map((s) => s.trim()).filter(Boolean) };
    if (q.reference) where.reference = { contains: q.reference };
    if (q.jobPublicId) where.job = { publicId: q.jobPublicId };
    if (q.from || q.to) {
      where.createdAt = {
        ...(q.from ? { gte: new Date(q.from) } : {}),
        ...(q.to ? { lte: new Date(q.to) } : {}),
      };
    }
    const [rows, total] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        where: where as never,
        orderBy: { id: 'desc' },
        take,
        skip,
        include: {
          job: { select: { publicId: true, title: true } },
          _count: { select: { payouts: true } },
          refund: { select: { publicId: true, status: true } },
        },
      }),
      this.prisma.paymentTransaction.count({ where: where as never }),
    ]);
    return {
      data: rows.map((r) => ({
        publicId: r.publicId,
        status: r.status,
        jobPublicId: r.job?.publicId ?? null,
        jobTitle: r.job?.title ?? null,
        grossPaise: r.grossPaise.toString(),
        commissionPaise: r.commissionPaise.toString(),
        netPaise: (r.amountPaise - r.commissionPaise).toString(),
        gatewayFeePaise: r.gatewayFeePaise.toString(),
        taxPaise: r.taxPaise.toString(),
        amountPaise: r.amountPaise.toString(),
        reference: r.reference,
        provider: r.provider,
        providerOrderId: r.providerOrderId,
        failureReason: r.failureReason,
        payouts: r._count.payouts,
        refund: r.refund,
        createdAt: r.createdAt.toISOString(),
        paidAt: r.paidAt?.toISOString() ?? null,
      })),
      meta: { total, take, skip, next: skip + take < total ? skip + take : null },
    };
  }

  async paymentOrderDetail(publicId: string) {
    const order = await this.prisma.paymentTransaction.findUnique({
      where: { publicId },
      include: {
        job: { select: { publicId: true, title: true } },
        recorder: { select: { publicId: true, phone: true } },
        earnings: {
          include: {
            earning: {
              select: {
                publicId: true,
                status: true,
                worker: { select: { publicId: true, fullName: true } },
              },
            },
          },
        },
        payouts: {
          include: { worker: { select: { publicId: true, fullName: true } } },
          orderBy: { id: 'asc' },
        },
        refund: true,
      },
    });
    if (!order) throw new ApiError('NOT_FOUND', 'Payment order not found');
    return {
      publicId: order.publicId,
      kind: order.kind,
      status: order.status,
      jobPublicId: order.job?.publicId ?? null,
      jobTitle: order.job?.title ?? null,
      grossPaise: order.grossPaise.toString(),
      commissionPaise: order.commissionPaise.toString(),
      netPaise: (order.amountPaise - order.commissionPaise).toString(),
      amountPaise: order.amountPaise.toString(),
      gatewayFeePaise: order.gatewayFeePaise.toString(),
      taxPaise: order.taxPaise.toString(),
      currency: order.currency,
      reference: order.reference,
      provider: order.provider,
      providerOrderId: order.providerOrderId,
      providerPaymentId: order.providerPaymentId,
      failureReason: order.failureReason,
      recordedBy: order.recorder,
      allocations: order.earnings.map((pe) => ({
        earningPublicId: pe.earning.publicId,
        earningStatus: pe.earning.status,
        workerPublicId: pe.earning.worker.publicId,
        workerName: pe.earning.worker.fullName,
        grossPaise: (pe.grossPaise ?? pe.amountPaise).toString(),
        commissionPaise: (pe.commissionPaise ?? 0n).toString(),
        netPaise: (pe.netPaise ?? pe.amountPaise).toString(),
      })),
      payouts: order.payouts.map((p) => ({
        publicId: p.publicId,
        status: p.status,
        amountPaise: p.amountPaise.toString(),
        workerPublicId: p.worker.publicId,
        workerName: p.worker.fullName,
        providerTransferId: p.providerTransferId,
        attempts: p.attempts,
        failureReason: p.failureReason,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString() ?? null,
      })),
      refund: order.refund
        ? {
            publicId: order.refund.publicId,
            status: order.refund.status,
            amountPaise: order.refund.amountPaise.toString(),
            reason: order.refund.reason,
            providerRefundId: order.refund.providerRefundId,
            createdAt: order.refund.createdAt.toISOString(),
          }
        : null,
      createdAt: order.createdAt.toISOString(),
      paidAt: order.paidAt?.toISOString() ?? null,
    };
  }

  async paymentsPayouts(q: { limit?: number; offset?: number; status?: string; jobPublicId?: string }) {
    const { take, skip } = this.listWindow(q);
    const where: Record<string, unknown> = {};
    if (q.status) where.status = { in: q.status.split(',').map((s) => s.trim()).filter(Boolean) };
    if (q.jobPublicId) where.transaction = { job: { publicId: q.jobPublicId } };
    const [rows, total] = await Promise.all([
      this.prisma.payout.findMany({
        where: where as never,
        orderBy: { id: 'desc' },
        take,
        skip,
        include: {
          worker: { select: { publicId: true, fullName: true } },
          earning: { select: { publicId: true } },
          transaction: { select: { publicId: true, job: { select: { publicId: true, title: true } } } },
        },
      }),
      this.prisma.payout.count({ where: where as never }),
    ]);
    return {
      data: rows.map((p) => ({
        publicId: p.publicId,
        status: p.status,
        amountPaise: p.amountPaise.toString(),
        workerPublicId: p.worker.publicId,
        workerName: p.worker.fullName,
        earningPublicId: p.earning.publicId,
        orderPublicId: p.transaction.publicId,
        jobPublicId: p.transaction.job?.publicId ?? null,
        jobTitle: p.transaction.job?.title ?? null,
        providerTransferId: p.providerTransferId,
        attempts: p.attempts,
        failureReason: p.failureReason,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString() ?? null,
      })),
      meta: { total, take, skip, next: skip + take < total ? skip + take : null },
    };
  }

  async refundOrder(caller: Caller, orderPublicId: string, reason: string) {
    const clean = (reason ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A refund reason is required');
    return this.phase1.refundCollection(caller.accountId, orderPublicId, clean);
  }

  async retryPayout(caller: Caller, payoutPublicId: string) {
    await this.phase1.retryPayout(caller.accountId, payoutPublicId);
    return { publicId: payoutPublicId, retried: true };
  }

  /** Reversal of a returned transfer (only from PAID). */
  async reversePayout(caller: Caller, payoutPublicId: string, reason: string) {
    const clean = (reason ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A reversal reason is required');
    await this.phase1.reversePayout(caller.accountId, payoutPublicId, clean);
    return { publicId: payoutPublicId, status: 'REVERSED' };
  }

  async forceFailPayout(caller: Caller, payoutPublicId: string, reason: string) {
    const clean = (reason ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A failure reason is required');
    await this.phase1.failPayout(caller.accountId, payoutPublicId, clean);
    return { publicId: payoutPublicId, status: 'FAILED' };
  }

  // ------------------------------------------------- P0-3 / P0-4 admin controls

  /** Queue visibility: work that is waiting, retrying or abandoned. */
  async payoutJobs(status?: string, limit?: number) {
    const [jobs, gate] = await Promise.all([
      this.payoutQueue.listJobs(status, limit ?? 50),
      this.payoutQueue.gate(),
    ]);
    return { data: jobs, meta: { gate } };
  }

  /**
   * P0-4: the admin switch can only ever STOP payouts. Clearing it returns to
   * whatever the deployment configuration allows — it cannot enable movement
   * the environment has switched off.
   */
  async setPayoutPause(caller: Caller, paused: boolean, reason: string) {
    const clean = (reason ?? '').trim();
    if (clean.length < 5) throw new ApiError('VALIDATION_FAILED', 'A reason is required');
    const before = await this.payoutQueue.isPaused();
    await this.prisma.platformConfig.upsert({
      where: { key: PAYOUTS_PAUSED_KEY },
      create: {
        key: PAYOUTS_PAUSED_KEY,
        valueJson: { paused, reason: clean } as never,
        updatedByAccountId: caller.accountId,
      },
      update: {
        valueJson: { paused, reason: clean } as never,
        updatedByAccountId: caller.accountId,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: caller.accountId,
        actorRole: 'ADMIN',
        action: paused ? 'PAYOUTS_PAUSED' : 'PAYOUTS_RESUMED',
        entityType: 'PLATFORM',
        entityPublicId: 'payouts',
        beforeJson: { paused: before } as never,
        afterJson: { paused, reason: clean } as never,
      },
    });
    return { paused, gate: await this.payoutQueue.gate() };
  }

  /** P0-1: resolve an ambiguous payout against the provider before retrying. */
  async reconcilePayout(caller: Caller, payoutPublicId: string) {
    const outcome = await this.payoutQueue.reconcile(payoutPublicId);
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: caller.accountId,
        actorRole: 'ADMIN',
        action: 'PAYOUT_RECONCILED',
        entityType: 'PAYOUT',
        entityPublicId: payoutPublicId,
        afterJson: { outcome } as never,
      },
    });
    return { publicId: payoutPublicId, outcome };
  }

  /** P0-2: resolve an ambiguous refund against the provider. Never re-refunds. */
  async reconcileRefundOrder(caller: Caller, orderPublicId: string) {
    const outcome = await this.phase1.reconcileRefund(caller.accountId, orderPublicId);
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: caller.accountId,
        actorRole: 'ADMIN',
        action: 'PAYMENT_REFUND_RECONCILED',
        entityType: 'PAYMENT',
        entityPublicId: orderPublicId,
        afterJson: { outcome } as never,
      },
    });
    return { publicId: orderPublicId, outcome };
  }

  // ---------------------------------------------- switch role (conversion)

  /**
   * Pending switch-role requests, oldest first. The reason the user typed is
   * the whole point of the queue — it sits next to who they are today and what
   * profile data they already have (so the reviewer can see whether approving
   * is a one-row flip or needs the other side filled in).
   */
  async roleChangeQueue() {
    const rows = await this.prisma.roleChangeRequest.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: {
        account: {
          select: {
            publicId: true,
            phone: true,
            role: true,
            status: true,
            workerProfile: { select: { fullName: true, city: true, areaId: true } },
            employerProfile: { select: { orgName: true, contactName: true, city: true } },
          },
        },
      },
    });
    return rows.map((r) => ({
      publicId: r.publicId,
      fromRole: r.fromRole,
      toRole: r.toRole,
      reason: r.reason,
      // Temporary/weekly vs contract basis — shown to the reviewer.
      workType:
        r.workType === 'DAILY' || r.workType === 'CONTRACT' ? r.workType : null,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      account: {
        publicId: r.account.publicId,
        phone: r.account.phone,
        role: r.account.role,
        status: r.account.status,
        name: r.account.workerProfile?.fullName ?? r.account.employerProfile?.orgName ?? null,
        city: r.account.workerProfile?.city ?? r.account.employerProfile?.city ?? null,
        // The flip needs a target profile; this says whether one already exists.
        targetProfileReady:
          r.toRole === 'employer' ? r.account.employerProfile != null : r.account.workerProfile != null,
        // Workers without an area cannot become employers (employer_profile needs one).
        blocked:
          r.toRole === 'employer' &&
          r.account.employerProfile == null &&
          (r.account.workerProfile?.areaId ?? null) == null,
      },
    }));
  }

  /**
   * Decide a switch-role request. APPROVED flips `account.role` and, when the
   * target profile does not exist yet, creates a minimal one from what the
   * account already has — the old profile row is never deleted, so earnings,
   * ratings and history survive the switch (that is what the app promises).
   */
  async decideRoleChange(caller: Caller, publicId: string, input: RoleChangeDecisionInput) {
    const request = await this.prisma.roleChangeRequest.findUnique({
      where: { publicId },
      include: {
        account: {
          include: { workerProfile: true, employerProfile: true },
        },
      },
    });
    if (!request) throw new ApiError('NOT_FOUND', 'Role change request not found');
    if (request.status !== 'PENDING') throw new ApiError('STATE_INVALID', 'This request was already decided');

    const account = request.account;

    if (input.decision === 'APPROVED') {
      if (request.toRole === 'employer' && !account.employerProfile) {
        const worker = account.workerProfile;
        if (!worker || worker.areaId == null) {
          throw new ApiError(
            'STATE_INVALID',
            'This worker has no area on their profile — ask them to add one, then approve',
          );
        }
      }
      if (request.toRole === 'worker' && !account.workerProfile && !account.employerProfile) {
        throw new ApiError('STATE_INVALID', 'This account has no profile to convert — ask them to complete signup');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.decision === 'APPROVED') {
        if (request.toRole === 'employer' && !account.employerProfile) {
          const worker = account.workerProfile!;
          await tx.employerProfile.create({
            data: {
              accountId: account.id,
              orgName: worker.fullName,
              orgType: 'INDIVIDUAL',
              contactName: worker.fullName,
              city: worker.city ?? 'Coimbatore',
              areaId: worker.areaId!,
              addressLine: worker.city ?? 'Not provided',
            },
          });
        }
        // What the user asked for at switch time (temp/weekly vs contract basis).
        const askedWorkType =
          request.workType === 'DAILY' || request.workType === 'CONTRACT'
            ? request.workType
            : null;
        if (request.toRole === 'worker' && !account.workerProfile) {
          const org = account.employerProfile;
          await tx.workerProfile.create({
            data: {
              accountId: account.id,
              fullName: org?.contactName ?? 'SWON user',
              city: org?.city ?? null,
              areaId: org?.areaId ?? null,
              workType: askedWorkType,
            },
          });
        } else if (request.toRole === 'worker' && askedWorkType != null) {
          // Coming back as a worker: keep the old profile, record the new pref.
          await tx.workerProfile.update({
            where: { accountId: account.id },
            data: { workType: askedWorkType },
          });
        }
        await tx.account.update({ where: { id: account.id }, data: { role: request.toRole } });
      }

      await tx.roleChangeRequest.update({
        where: { id: request.id },
        data: {
          status: input.decision,
          decisionNote: input.note ?? null,
          decidedById: caller.accountId,
          decidedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          actorAccountId: caller.accountId,
          actorRole: 'ADMIN',
          action: input.decision === 'APPROVED' ? 'ROLE_CHANGE_APPROVED' : 'ROLE_CHANGE_REJECTED',
          entityType: 'ACCOUNT',
          entityPublicId: account.publicId,
          beforeJson: { role: account.role, request: request.publicId } as never,
          afterJson: {
            role: input.decision === 'APPROVED' ? request.toRole : account.role,
            note: input.note ?? null,
          } as never,
        },
      });
    });

    return { publicId, status: input.decision };
  }

  // -------------------------------------------------------------- analytics
  /**
   * Growth dashboard (read-only). Every figure is a straight aggregate over
   * rows the payments/ledger modules already write — nothing is recomputed or
   * cached here, so the console can never disagree with finance.
   */
  async analyticsOverview(daysRaw?: string) {
    const n = Number(daysRaw);
    const days = n === 7 || n === 90 ? n : 30;
    const since = new Date(Date.now() - days * 86_400_000);
    const paise = (v: bigint | null | undefined): number => Number(v ?? 0);

    const [collected, refunded, payoutsPaid, wagesApproved, wagesHeld, signupRows, jobsPosted, jobsPublished, jobsOpen, cityRows, categoryRows] =
      await Promise.all([
        this.prisma.paymentTransaction.aggregate({
          where: { status: 'PAID', createdAt: { gte: since } },
          _sum: { amountPaise: true, commissionPaise: true },
          _count: { _all: true },
        }),
        this.prisma.paymentRefund.aggregate({
          where: { status: 'SUCCEEDED', createdAt: { gte: since } },
          _sum: { amountPaise: true },
          _count: { _all: true },
        }),
        this.prisma.payout.aggregate({
          where: { status: 'PAID', createdAt: { gte: since } },
          _sum: { amountPaise: true },
          _count: { _all: true },
        }),
        this.prisma.earning.aggregate({
          where: { status: { in: ['APPROVED', 'PROCESSING'] }, createdAt: { gte: since } },
          _sum: { amountPaise: true },
          _count: { _all: true },
        }),
        this.prisma.earning.aggregate({ where: { status: 'ON_HOLD' }, _sum: { amountPaise: true }, _count: { _all: true } }),
        this.prisma.$queryRaw<{ day: Date; role: string | null; n: bigint }[]>`
          SELECT DATE(created_at) AS day, role, COUNT(*) AS n FROM account
          WHERE created_at >= ${since} GROUP BY DATE(created_at), role ORDER BY day ASC`,
        this.prisma.job.count({ where: { createdAt: { gte: since } } }),
        this.prisma.job.count({ where: { publishedAt: { not: null }, createdAt: { gte: since } } }),
        this.prisma.job.count({ where: { status: { in: ['OPEN', 'HIRING'] }, hiddenAt: null } }),
        this.prisma.job.groupBy({
          by: ['city'],
          where: { createdAt: { gte: since } },
          _count: { _all: true },
          orderBy: { _count: { city: 'desc' } },
          take: 8,
        }),
        this.prisma.job.groupBy({
          by: ['categoryId'],
          where: { createdAt: { gte: since } },
          _count: { _all: true },
          orderBy: { _count: { categoryId: 'desc' } },
          take: 8,
        }),
      ]);

    const categories = await this.prisma.jobCategory.findMany({
      where: { id: { in: categoryRows.map((c) => c.categoryId) } },
      select: { id: true, name: true, code: true },
    });

    const byDay = new Map<string, { date: string; workers: number; employers: number; other: number }>();
    for (const row of signupRows) {
      const date = new Date(row.day).toISOString().slice(0, 10);
      const bucket = byDay.get(date) ?? { date, workers: 0, employers: 0, other: 0 };
      const count = Number(row.n);
      if (row.role === 'worker') bucket.workers += count;
      else if (row.role === 'employer') bucket.employers += count;
      else bucket.other += count;
      byDay.set(date, bucket);
    }

    return {
      rangeDays: days,
      collectedPaise: paise(collected._sum.amountPaise),
      commissionPaise: paise(collected._sum.commissionPaise),
      collectedCount: collected._count._all,
      refundedPaise: paise(refunded._sum.amountPaise),
      refundedCount: refunded._count._all,
      payoutsPaidPaise: paise(payoutsPaid._sum.amountPaise),
      payoutsPaidCount: payoutsPaid._count._all,
      wagesApprovedPaise: paise(wagesApproved._sum.amountPaise),
      wagesApprovedCount: wagesApproved._count._all,
      wagesHeldPaise: paise(wagesHeld._sum.amountPaise),
      wagesHeldCount: wagesHeld._count._all,
      signupsByDay: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
      jobsPosted,
      jobsPublished,
      jobsOpen,
      byCity: cityRows.map((c) => ({ city: c.city, jobs: c._count._all })),
      byCategory: categoryRows.map((c) => ({
        name: categories.find((k) => k.id === c.categoryId)?.name ?? 'Unknown',
        code: categories.find((k) => k.id === c.categoryId)?.code ?? '-',
        jobs: c._count._all,
      })),
    };
  }

  // ------------------------------------------------------------ trust desk
  /**
   * Behavioural risk signals for the trust & safety desk. We store no device
   * or IP fingerprint, so this is deliberately behaviour-only: poor ratings,
   * repeat no-shows, and referral rewards for people who never worked.
   * A dismissal is an audit row, not a table — it persists without a schema
   * change and stays visible in the audit trail.
   */
  async trustSignals() {
    const since = new Date(Date.now() - 30 * 86_400_000);

    const [lowRatings, noShows, referrals] = await Promise.all([
      this.prisma.$queryRaw<
        {
          ratingPublicId: string;
          score: number;
          comment: string | null;
          createdAt: Date;
          accountPublicId: string;
          phone: string;
          role: string | null;
          jobPublicId: string;
          jobTitle: string;
        }[]
      >`
        SELECT r.public_id AS ratingPublicId, r.score, r.comment, r.created_at AS createdAt,
               a.public_id AS accountPublicId, a.phone, a.role,
               j.public_id AS jobPublicId, j.title AS jobTitle
        FROM rating r
        JOIN account a ON a.id = r.ratee_account_id
        JOIN job j ON j.id = r.job_id
        WHERE r.score <= 2 AND r.created_at >= ${since}
        ORDER BY r.created_at DESC LIMIT 25`,
      this.prisma.$queryRaw<
        { accountPublicId: string; phone: string; fullName: string | null; noShows: bigint; lastAt: Date }[]
      >`
        SELECT a.public_id AS accountPublicId, a.phone, wp.full_name AS fullName,
               COUNT(*) AS noShows, MAX(ar.created_at) AS lastAt
        FROM attendance_record ar
        JOIN worker_profile wp ON wp.id = ar.worker_profile_id
        JOIN account a ON a.id = wp.account_id
        WHERE ar.status = 'NO_SHOW' AND ar.created_at >= ${since}
        GROUP BY a.public_id, a.phone, wp.full_name
        HAVING COUNT(*) >= 2
        ORDER BY noShows DESC LIMIT 25`,
      this.prisma.$queryRaw<
        {
          rewardPublicId: string;
          status: string;
          amountPaise: number;
          createdAt: Date;
          referrerPublicId: string;
          referrerPhone: string;
          refereePublicId: string;
          refereePhone: string;
        }[]
      >`
        SELECT rr.public_id AS rewardPublicId, rr.status, rr.amount_paise AS amountPaise, rr.created_at AS createdAt,
               refr.public_id AS referrerPublicId, refr.phone AS referrerPhone,
               ree.public_id AS refereePublicId, ree.phone AS refereePhone
        FROM referral_reward rr
        JOIN account refr ON refr.id = rr.referrer_account_id
        JOIN account ree ON ree.id = rr.referee_account_id
        WHERE rr.status IN ('PENDING', 'EARNED') AND rr.created_at >= ${since}
          AND NOT EXISTS (
            SELECT 1 FROM earning e JOIN worker_profile wp ON wp.id = e.worker_profile_id
            WHERE wp.account_id = rr.referee_account_id)
        ORDER BY rr.created_at DESC LIMIT 25`,
    ]);

    // Dismissals live in the append-only audit trail; ignore signals already
    // dismissed against the same target inside the window.
    const dismissals = await this.prisma.auditLog.findMany({
      where: { action: 'TRUST_SIGNAL_DISMISSED', entityType: 'TRUST_SIGNAL', at: { gte: since } },
      select: { entityPublicId: true, afterJson: true },
    });
    const dismissed = new Set(
      dismissals.map((d) => `${(d.afterJson as { kind?: string } | null)?.kind ?? ''}:${d.entityPublicId}`),
    );
    const keep = <T,>(kind: string, id: string | undefined, row: T): T | null =>
      id && dismissed.has(`${kind}:${id}`) ? null : row;

    return {
      lowRatings: lowRatings
        .map((r) =>
          keep('LOW_RATING', r.accountPublicId, {
            kind: 'LOW_RATING',
            id: r.accountPublicId,
            label: `${r.score}★ on “${r.jobTitle}”`,
            detail: r.comment ?? '',
            phone: r.phone,
            role: r.role,
            at: new Date(r.createdAt).toISOString(),
            jobPublicId: r.jobPublicId,
          }),
        )
        .filter((r): r is NonNullable<typeof r> => r !== null),
      noShows: noShows
        .map((r) =>
          keep('NO_SHOW', r.accountPublicId, {
            kind: 'NO_SHOW',
            id: r.accountPublicId,
            label: `${Number(r.noShows)} no-shows in 30 days`,
            detail: r.fullName ?? 'Unnamed worker',
            phone: r.phone,
            role: 'worker' as string | null,
            at: new Date(r.lastAt).toISOString(),
            jobPublicId: null as string | null,
          }),
        )
        .filter((r): r is NonNullable<typeof r> => r !== null),
      referrals: referrals
        .map((r) =>
          keep('DEAD_REFERRAL', r.referrerPublicId, {
            kind: 'DEAD_REFERRAL',
            id: r.referrerPublicId,
            label: `₹${(Number(r.amountPaise) / 100).toFixed(0)} referral reward, referee never worked`,
            detail: `referee ${r.refereePhone}`,
            phone: r.referrerPhone,
            role: 'worker' as string | null,
            at: new Date(r.createdAt).toISOString(),
            jobPublicId: null as string | null,
          }),
        )
        .filter((r): r is NonNullable<typeof r> => r !== null),
    };
  }

  /** Hide a signal for 30 days (append-only audit row, no schema change). */
  async dismissSignal(caller: Caller, input: { kind: string; publicId: string; note?: string }) {
    const kind = (input.kind ?? '').trim().toUpperCase();
    if (!['LOW_RATING', 'NO_SHOW', 'DEAD_REFERRAL'].includes(kind)) {
      throw new ApiError('VALIDATION_FAILED', 'Unknown signal kind');
    }
    const publicId = (input.publicId ?? '').trim();
    if (!publicId) throw new ApiError('VALIDATION_FAILED', 'A target account is required');
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: caller.accountId,
        actorRole: 'ADMIN',
        action: 'TRUST_SIGNAL_DISMISSED',
        entityType: 'TRUST_SIGNAL',
        entityPublicId: publicId.slice(0, 30),
        afterJson: { kind, note: (input.note ?? '').trim() || null } as never,
      },
    });
    return { kind, publicId, dismissed: true };
  }

  // -------------------------------------------------------- bulk + export
  /** Bulk "delete user" — same safe reset, capped and audited per account. */
  async bulkDeleteAccounts(caller: Caller, publicIds: unknown) {
    if (!Array.isArray(publicIds) || publicIds.length === 0) {
      throw new ApiError('VALIDATION_FAILED', 'Select at least one account');
    }
    const ids = [...new Set(publicIds.filter((v): v is string => typeof v === 'string' && v.length > 0))];
    if (ids.length === 0) throw new ApiError('VALIDATION_FAILED', 'Select at least one account');
    if (ids.length > 50) throw new ApiError('VALIDATION_FAILED', 'At most 50 accounts can be deleted at once');

    const results: { publicId: string; ok: boolean; reason?: string }[] = [];
    for (const publicId of ids) {
      try {
        await this.resetAccount(caller, publicId);
        results.push({ publicId, ok: true });
      } catch (e) {
        const err = e as { code?: string; message?: string };
        results.push({ publicId, ok: false, reason: err.message ?? 'Failed' });
      }
    }
    return {
      requested: ids.length,
      deleted: results.filter((r) => r.ok).length,
      refused: results.filter((r) => !r.ok),
    };
  }

  /** CSV of the current account search — same filters as the console list. */
  async exportAccountsCsv(query?: string, status?: string, role?: string) {
    const q = (query ?? '').trim();
    const rows = await this.prisma.account.findMany({
      where: {
        ...(q ? { OR: [{ phone: { contains: q } }, { publicId: { startsWith: q } }] } : {}),
        ...(status ? { status } : {}),
        ...(role ? { role } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 5000,
      include: {
        workerProfile: { select: { fullName: true } },
        employerProfile: { select: { orgName: true, contactName: true } },
      },
    });
    const esc = (v: string | null | undefined): string => {
      const s = v ?? '';
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      'public_id,phone,role,status,name,created_at,last_login_at',
      ...rows.map((a) =>
        [
          a.publicId,
          a.phone,
          a.role ?? '',
          a.status,
          a.workerProfile?.fullName ?? a.employerProfile?.orgName ?? a.employerProfile?.contactName ?? '',
          a.createdAt.toISOString(),
          a.lastLoginAt?.toISOString() ?? '',
        ]
          .map(esc)
          .join(','),
      ),
    ];
    return {
      filename: `swon-accounts-${new Date().toISOString().slice(0, 10)}.csv`,
      rows: rows.length,
      csv: lines.join('\n'),
    };
  }

  // ---------------------------------------------------------- announcements
  /** Recipients for an announcement; the console previews the exact count. */
  private async broadcastAudience(input: { audience?: string; city?: string; role?: string }) {
    const audience = (input.audience ?? 'ALL').toUpperCase();
    if (!['ALL', 'CITY', 'ROLE'].includes(audience)) {
      throw new ApiError('VALIDATION_FAILED', 'Audience must be ALL, CITY or ROLE');
    }
    const city = (input.city ?? '').trim();
    const role = (input.role ?? '').trim();
    if (audience === 'CITY' && !city) throw new ApiError('VALIDATION_FAILED', 'Pick a city for a city audience');
    if (audience === 'ROLE' && !['worker', 'employer'].includes(role)) {
      throw new ApiError('VALIDATION_FAILED', 'Role audience must be worker or employer');
    }
    const rows = await this.prisma.account.findMany({
      where: {
        status: 'ACTIVE',
        role: audience === 'ROLE' ? role : { in: ['worker', 'employer'] },
        ...(audience === 'CITY'
          ? {
              OR: [
                { workerProfile: { city } },
                { employerProfile: { city } },
              ],
            }
          : {}),
      },
      select: { id: true, phone: true, role: true },
      take: 2000,
    });
    return { audience, city: city || null, role: role || null, rows };
  }

  private static maskPhone(phone: string): string {
    return phone.length > 4 ? `••••••${phone.slice(-4)}` : phone;
  }

  async broadcastPreview(input: { audience?: string; city?: string; role?: string }) {
    const { audience, city, role, rows } = await this.broadcastAudience(input);
    return {
      audience,
      city,
      role,
      recipients: rows.length,
      workers: rows.filter((r) => r.role === 'worker').length,
      employers: rows.filter((r) => r.role === 'employer').length,
      sample: rows.slice(0, 5).map((r) => AdminService.maskPhone(r.phone)),
      cap: 500,
    };
  }

  /**
   * Send an in-app announcement to the pre-viewed audience.
   * Delivery is INAPP only: push needs a device build and SMS needs the DLT
   * template, so neither is claimed here. titleKey carries the message text
   * because the mobile inbox renders `dictionary[eventKey] ?? titleKey`.
   */
  async broadcast(
    caller: Caller,
    input: {
      audience?: string;
      city?: string;
      role?: string;
      message?: string;
      expectedRecipients?: number;
    },
  ) {
    const message = (input.message ?? '').trim();
    if (message.length < 5) throw new ApiError('VALIDATION_FAILED', 'Message must be at least 5 characters');
    // notification.title_key is VARCHAR(191) — the message is stored there for
    // the inbox, so cap well under the column width.
    if (message.length > 180) throw new ApiError('VALIDATION_FAILED', 'Message must be 180 characters or fewer');
    const { audience, city, role, rows } = await this.broadcastAudience(input);
    if (rows.length === 0) throw new ApiError('STATE_INVALID', 'No active accounts match this audience');
    if (rows.length > 500) {
      throw new ApiError('VALIDATION_FAILED', `Audience is ${rows.length} accounts — narrow it to 500 or fewer`);
    }
    const expected = Number(input.expectedRecipients);
    if (!Number.isFinite(expected) || expected !== rows.length) {
      throw new ApiError('STATE_INVALID', `Audience changed (now ${rows.length}) — preview it again`);
    }

    let sent = 0;
    for (let i = 0; i < rows.length; i += 100) {
      const chunk = rows.slice(i, i + 100);
      const res = await this.prisma.notification.createMany({
        data: chunk.map((r) => ({
          recipientAccountId: r.id,
          eventKey: 'ADMIN_ANNOUNCEMENT',
          titleKey: message,
          bodyParams: { message } as never,
        })),
      });
      sent += res.count;
    }

    await this.prisma.auditLog.create({
      data: {
        actorAccountId: caller.accountId,
        actorRole: 'ADMIN',
        action: 'BROADCAST_SENT',
        entityType: 'BROADCAST',
        entityPublicId: `bc_${Date.now()}`.slice(0, 30),
        afterJson: { audience, city, role, recipients: sent, message } as never,
      },
    });
    return { sent, audience, city, role };
  }
}
