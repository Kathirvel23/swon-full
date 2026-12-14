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
import { Injectable, Logger, Optional } from '@nestjs/common';
import { OpsAlertService } from '../finance/ops-alert.service.js';
import { RunLockService } from '../finance/ops-run-lock.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LEDGER_ACCOUNTS } from './ledger.service.js';
let LedgerIntegrityService = class LedgerIntegrityService {
    prisma;
    lock;
    alerts;
    logger = new Logger('LedgerIntegrity');
    constructor(prisma, lock, alerts) {
        this.prisma = prisma;
        this.lock = lock;
        this.alerts = alerts;
    }
    async run(input = {}) {
        const startedAt = Date.now();
        const lockName = 'ledger_integrity';
        if (this.lock) {
            const acquired = await this.lock.acquire(lockName, input.source ?? 'MANUAL');
            if (!acquired) {
                return {
                    skipped: true,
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
        }
        finally {
            if (this.lock)
                await this.lock.release(lockName);
        }
    }
    async runLocked(input, startedAt) {
        const occurredAt = input.from || input.to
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
        const issues = [];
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
                if (!LEDGER_ACCOUNTS.includes(entry.accountCode)) {
                    issues.push({
                        code: 'UNKNOWN_ACCOUNT',
                        eventPublicId: event.publicId,
                        detail: entry.accountCode,
                    });
                }
                if (entry.direction === 'DEBIT')
                    debits += entry.amountPaise;
                else if (entry.direction === 'CREDIT')
                    credits += entry.amountPaise;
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
        const byReference = new Map();
        for (const event of events) {
            const key = `${event.eventType}:${event.referencePublicId}`;
            byReference.set(key, (byReference.get(key) ?? 0) + 1);
        }
        for (const [key, count] of byReference) {
            if (count > 1)
                issues.push({ code: 'DUPLICATE_EVENT', detail: `${key} ×${count}` });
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
            const active = new Set(codes.map((c) => `INTEGRITY_${c}`));
            for (const missing of report.missingLedgerEvents)
                active.add(`INTEGRITY_${String(missing.code)}`);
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
                    report: report,
                    triggeredByAccountId: input.actorAccountId ?? null,
                    source: input.source ?? 'MANUAL',
                    durationMs,
                },
            });
        }
        this.logger.log(`integrity ${report.issueCount === 0 ? 'OK' : 'ISSUES'} — ${report.eventsChecked} events, ${report.issueCount} problems, ${durationMs}ms${input.dryRun ? ' (dry run)' : ''}`);
        return { ...report, durationMs, source: input.source ?? 'MANUAL' };
    }
    async findMissingEntries(where) {
        const range = where.occurredAt ?? {};
        const missing = [];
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
                if (!refunded.has(ref))
                    missing.push({ code: 'MISSING_REFUND_EVENT', reference: ref });
            }
        }
        return missing;
    }
    async latest() {
        const run = await this.prisma.ledgerIntegrityRun.findFirst({ orderBy: { createdAt: 'desc' } });
        if (!run)
            return null;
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
};
LedgerIntegrityService = __decorate([
    Injectable(),
    __param(1, Optional()),
    __param(2, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        RunLockService,
        OpsAlertService])
], LedgerIntegrityService);
export { LedgerIntegrityService };
//# sourceMappingURL=ledger-integrity.service.js.map