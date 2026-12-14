var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { todayIst } from '../common/ist.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EVENT, eventKeys, payoutPaidLegs } from '../ledger/ledger-posting.js';
import { LedgerService } from '../ledger/ledger.service.js';
import { PAYMENT_GATEWAY } from './payment-gateway.port.js';
import { PAYOUT_MAX_ATTEMPTS, checkPayoutLimits, payoutAttemptKey, payoutBackoffMs, payoutGate, } from './payout-policy.js';
export const PAYOUTS_PAUSED_KEY = 'PAYOUTS_PAUSED';
let PayoutQueueService = class PayoutQueueService {
    prisma;
    config;
    dispatcher;
    gateway;
    ledger;
    logger = new Logger('PayoutQueue');
    workerId = `w${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
    timer = null;
    ticking = false;
    stopped = false;
    staleLockMs = 10 * 60_000;
    constructor(prisma, config, dispatcher, gateway, ledger) {
        this.prisma = prisma;
        this.config = config;
        this.dispatcher = dispatcher;
        this.gateway = gateway;
        this.ledger = ledger;
    }
    onModuleInit() {
        if (!this.workerEnabled) {
            this.logger.warn('Payout processor disabled (PAYOUT_WORKER_ENABLED=false) — jobs will queue, nothing executes');
            return;
        }
        void this.recoverStale().catch((e) => this.logger.error(`recoverStale failed: ${String(e)}`));
        this.timer = setInterval(() => void this.tick(), this.intervalMs);
        this.timer.unref?.();
        this.logger.log(`Payout processor started (interval ${this.intervalMs}ms, provider ${this.gateway.name})`);
    }
    onModuleDestroy() {
        this.stopped = true;
        if (this.timer)
            clearInterval(this.timer);
        this.timer = null;
    }
    get workerEnabled() {
        return this.config.get('payments.payoutWorkerEnabled') !== false;
    }
    get intervalMs() {
        return this.config.get('payments.payoutWorkerIntervalMs') ?? 5_000;
    }
    get envEnabled() {
        return this.config.get('payments.payoutsEnabled') === true;
    }
    get maxPayoutPaise() {
        return BigInt(this.config.get('payments.payoutMaxPaise') ?? 5_000_000);
    }
    get dailyMaxPaise() {
        return BigInt(this.config.get('payments.payoutDailyMaxPaise') ?? 20_000_000);
    }
    async isPaused() {
        const row = await this.prisma.platformConfig.findUnique({ where: { key: PAYOUTS_PAUSED_KEY } });
        const value = row?.valueJson;
        return value?.paused === true;
    }
    async gate() {
        return payoutGate({
            envEnabled: this.envEnabled,
            paused: await this.isPaused(),
            providerAvailable: this.gateway.available,
        });
    }
    async enqueueInTransaction(tx, payoutIds) {
        if (payoutIds.length === 0)
            return 0;
        const { count } = await tx.payoutJob.createMany({
            data: payoutIds.map((payoutId) => ({ payoutId })),
            skipDuplicates: true,
        });
        return count;
    }
    async enqueuePayout(payoutId) {
        await this.prisma.payoutJob.createMany({
            data: [{ payoutId }],
            skipDuplicates: true,
        });
    }
    async requeue(payoutId) {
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
    async recoverStale(now = new Date()) {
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
        if (adoptable.length > 0)
            await this.enqueueInTransactionless(adoptable.map((p) => p.id));
        const adopted = adoptable.length;
        if (released.count > 0 || adopted > 0) {
            this.logger.warn(`recovered: ${released.count} stale lock(s) released, ${adopted} orphan payout(s) adopted`);
        }
        return released.count + adopted;
    }
    async enqueueInTransactionless(payoutIds) {
        await this.prisma.payoutJob.createMany({
            data: payoutIds.map((payoutId) => ({ payoutId })),
            skipDuplicates: true,
        });
    }
    async tick(limit = 10) {
        if (this.ticking || this.stopped)
            return { claimed: 0, done: 0, retry: 0, dead: 0, parked: 0 };
        this.ticking = true;
        const stats = { claimed: 0, done: 0, retry: 0, dead: 0, parked: 0 };
        try {
            if ((await this.gate()) !== 'RUN')
                return stats;
            const claimed = await this.claim(limit);
            stats.claimed = claimed.length;
            for (const jobId of claimed) {
                const outcome = await this.executeOne(jobId);
                if (outcome === 'DONE')
                    stats.done += 1;
                else if (outcome === 'RETRY')
                    stats.retry += 1;
                else if (outcome === 'DEAD')
                    stats.dead += 1;
                else
                    stats.parked += 1;
            }
            return stats;
        }
        finally {
            this.ticking = false;
        }
    }
    async claim(limit) {
        const now = new Date();
        const candidates = await this.prisma.payoutJob.findMany({
            where: { status: 'PENDING', nextAttemptAt: { lte: now } },
            orderBy: { id: 'asc' },
            take: limit,
            select: { id: true },
        });
        const claimed = [];
        for (const { id } of candidates) {
            const won = await this.prisma.payoutJob.updateMany({
                where: { id, status: 'PENDING' },
                data: { status: 'PROCESSING', lockedAt: new Date(), lockedBy: this.workerId },
            });
            if (won.count === 1)
                claimed.push(id);
        }
        return claimed;
    }
    async executeOne(jobId) {
        const job = await this.prisma.payoutJob.findUnique({
            where: { id: jobId },
            include: {
                payout: {
                    include: { earning: { select: { publicId: true } } },
                },
            },
        });
        if (!job)
            return 'PARKED';
        const payout = job.payout;
        if (payout.status === 'PAID' || payout.status === 'REVERSED') {
            await this.finishJob(job.id, 'DONE', null);
            return 'DONE';
        }
        if (payout.reconcileRequired) {
            await this.finishJob(job.id, 'DEAD', 'Reconciliation required — a previous provider call has an unknown outcome');
            return 'DEAD';
        }
        const gate = await this.gate();
        if (gate !== 'RUN') {
            await this.release(job.id, gate === 'PROVIDER_OFF' ? 'Provider not configured' : 'Payouts paused');
            return 'PARKED';
        }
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
        const attemptKey = payoutAttemptKey(payout.publicId, attemptNo);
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
        let result;
        try {
            result = await this.gateway.createPayout({
                payoutPublicId: payout.publicId,
                amountPaise: payout.amountPaise,
                currency: 'INR',
                recipientRef: payout.recipientRef ?? `mock:${payout.workerProfileId}`,
                description: `SWON payout ${payout.publicId}`,
                idempotencyKey: attemptKey,
            });
        }
        catch (e) {
            const message = e.message.slice(0, 255);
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
                await this.ledger.postInTransaction(tx, {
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
    async retryOrBury(job, attemptNo, reason) {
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
    async reserveDailyLimit(amountPaise) {
        const day = todayIst();
        return this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw `INSERT INTO payout_day_total (day, total_paise, updated_at)
        VALUES (${day}, 0, NOW(3)) ON DUPLICATE KEY UPDATE day = day`;
            const rows = await tx.$queryRaw `
        SELECT total_paise FROM payout_day_total WHERE day = ${day} FOR UPDATE`;
            const dayTotal = rows[0]?.total_paise ?? 0n;
            const verdict = checkPayoutLimits({
                amountPaise,
                dayTotalPaise: dayTotal,
                maxPayoutPaise: this.maxPayoutPaise,
                dailyMaxPaise: this.dailyMaxPaise,
            });
            if (!verdict.ok)
                return verdict;
            await tx.$executeRaw `UPDATE payout_day_total SET total_paise = total_paise + ${amountPaise}, updated_at = NOW(3)
        WHERE day = ${day}`;
            return verdict;
        });
    }
    async reconcile(payoutPublicId) {
        const payout = await this.prisma.payout.findUnique({ where: { publicId: payoutPublicId } });
        if (!payout)
            return 'STILL_UNKNOWN';
        if (payout.status === 'PAID')
            return 'PAID';
        if (typeof this.gateway.lookupPayout !== 'function')
            return 'UNSUPPORTED';
        const key = payout.idempotencyKey;
        const found = await this.gateway.lookupPayout({ idempotencyKey: key, payoutPublicId: payout.publicId });
        await this.prisma.payout.update({
            where: { id: payout.id },
            data: { lastCheckedAt: new Date() },
        });
        if (!found) {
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
                await this.ledger.postInTransaction(tx, {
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
    async release(jobId, reason) {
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
    async finishJob(jobId, status, error) {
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
    async audit(action, entityPublicId, after) {
        await this.prisma.auditLog.create({
            data: {
                actorRole: 'SYSTEM',
                action,
                entityType: 'PAYOUT',
                entityPublicId,
                afterJson: after,
            },
        });
    }
    async notifyWorker(workerProfileId, payoutPublicId, state) {
        const worker = await this.prisma.workerProfile.findUnique({
            where: { id: workerProfileId },
            select: { accountId: true },
        });
        if (!worker)
            return;
        await this.dispatcher.enqueue({
            eventKey: 'PAYMENT_RECORDED',
            recipientAccountIds: [worker.accountId],
            contextType: 'EARNING',
            contextPublicId: payoutPublicId,
            args: { state },
        });
    }
    async listJobs(status, limit = 50) {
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
};
PayoutQueueService = __decorate([
    Injectable(),
    __param(3, Inject(PAYMENT_GATEWAY)),
    __metadata("design:paramtypes", [PrismaService,
        ConfigService,
        DispatcherService, Object, LedgerService])
], PayoutQueueService);
export { PayoutQueueService };
//# sourceMappingURL=payout-queue.service.js.map