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
import { LedgerIntegrityService } from '../ledger/ledger-integrity.service.js';
import { LEDGER_ACCOUNTS } from '../ledger/ledger.service.js';
let FinancialPeriodService = class FinancialPeriodService {
    prisma;
    integrity;
    constructor(prisma, integrity) {
        this.prisma = prisma;
        this.integrity = integrity;
    }
    periodBounds(periodKey) {
        if (!/^\d{4}-\d{2}$/.test(periodKey)) {
            throw new ApiError('VALIDATION_FAILED', 'periodKey must be YYYY-MM');
        }
        const [year, month] = periodKey.split('-').map(Number);
        if (month < 1 || month > 12)
            throw new ApiError('VALIDATION_FAILED', 'periodKey month must be 01-12');
        const IST_OFFSET_MS = 330 * 60_000;
        const startAt = new Date(Date.UTC(year, month - 1, 1) - IST_OFFSET_MS);
        const endAt = new Date(Date.UTC(year, month, 1) - IST_OFFSET_MS);
        return { startAt, endAt };
    }
    currentPeriodKey(now = new Date()) {
        return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 7);
    }
    async report(periodKey, options = {}) {
        const { startAt, endAt } = this.periodBounds(periodKey);
        const stored = await this.prisma.financialPeriod.findUnique({ where: { periodKey } });
        if (stored?.status === 'CLOSED' && options.live !== true && stored.totals) {
            const snapshot = stored.totals;
            return {
                ...snapshot,
                status: 'CLOSED',
                source: 'SNAPSHOT',
                provenance: {
                    ...snapshot.provenance,
                    closedBy: stored.closedByAccountId?.toString() ?? null,
                    closedAt: stored.closedAt?.toISOString() ?? null,
                },
            };
        }
        const [openingRows, periodRows] = await Promise.all([
            this.prisma.ledgerEntry.groupBy({
                by: ['accountCode', 'direction'],
                where: { event: { occurredAt: { lt: startAt } } },
                _sum: { amountPaise: true },
            }),
            this.prisma.ledgerEntry.groupBy({
                by: ['accountCode', 'direction'],
                where: { event: { occurredAt: { gte: startAt, lt: endAt } } },
                _sum: { amountPaise: true },
            }),
        ]);
        const table = new Map();
        for (const account of LEDGER_ACCOUNTS) {
            table.set(account, { openingDebit: 0n, openingCredit: 0n, debit: 0n, credit: 0n });
        }
        const bump = (rows, field) => {
            for (const row of rows) {
                const entry = table.get(row.accountCode) ??
                    { openingDebit: 0n, openingCredit: 0n, debit: 0n, credit: 0n };
                entry[field] += row._sum.amountPaise ?? 0n;
                table.set(row.accountCode, entry);
            }
        };
        bump(openingRows.filter((r) => r.direction === 'DEBIT'), 'openingDebit');
        bump(openingRows.filter((r) => r.direction === 'CREDIT'), 'openingCredit');
        bump(periodRows.filter((r) => r.direction === 'DEBIT'), 'debit');
        bump(periodRows.filter((r) => r.direction === 'CREDIT'), 'credit');
        const accounts = [...table.entries()]
            .map(([accountCode, v]) => ({
            accountCode,
            openingPaise: (v.openingDebit - v.openingCredit).toString(),
            debitPaise: v.debit.toString(),
            creditPaise: v.credit.toString(),
            closingPaise: (v.openingDebit - v.openingCredit + v.debit - v.credit).toString(),
        }))
            .sort((a, b) => a.accountCode.localeCompare(b.accountCode));
        const totalDebit = accounts.reduce((sum, a) => sum + BigInt(a.debitPaise), 0n);
        const totalCredit = accounts.reduce((sum, a) => sum + BigInt(a.creditPaise), 0n);
        const closingSum = accounts.reduce((sum, a) => sum + BigInt(a.closingPaise), 0n);
        const settlementRefs = await this.prisma.providerSettlementItem.findMany({
            select: { providerTransactionId: true },
            take: 5000,
        });
        const refs = settlementRefs.map((r) => r.providerTransactionId);
        const [openAlerts, unresolvedSettlementItems, deadPayoutJobs, ledgerEventCount, ledgerEntryCount, unmatchedInternal] = await Promise.all([
            this.prisma.opsAlert.count({ where: { status: 'OPEN' } }),
            this.prisma.providerSettlementItem.count({
                where: { resolvedStatus: null, status: { not: 'MATCHED' } },
            }),
            this.prisma.payoutJob.count({ where: { status: 'DEAD' } }),
            this.prisma.ledgerEvent.count({ where: { occurredAt: { gte: startAt, lt: endAt } } }),
            this.prisma.ledgerEntry.count({ where: { event: { occurredAt: { gte: startAt, lt: endAt } } } }),
            this.prisma.paymentTransaction.count({
                where: {
                    kind: 'COLLECTION',
                    status: { in: ['PAID', 'REFUNDED'] },
                    paidAt: { gte: startAt, lt: endAt },
                    ...(refs.length > 0 ? { providerPaymentId: { notIn: refs } } : {}),
                },
            }),
        ]);
        let integrity = {
            status: 'UNKNOWN',
            issueCount: 0,
        };
        if (!options.skipIntegrity) {
            const sweep = await this.integrity.run({ from: startAt, to: endAt, dryRun: true, alerts: false });
            integrity = { status: sweep.issueCount === 0 ? 'OK' : 'ISSUES', issueCount: sweep.issueCount };
        }
        const report = {
            periodKey,
            startAt: startAt.toISOString(),
            endAt: endAt.toISOString(),
            timezone: 'Asia/Kolkata',
            generatedAt: new Date().toISOString(),
            status: stored?.status ?? 'DRAFT',
            source: 'LIVE',
            accounts,
            trialBalance: {
                debitPaise: totalDebit.toString(),
                creditPaise: totalCredit.toString(),
                balanced: totalDebit === totalCredit,
                closingSumPaise: closingSum.toString(),
            },
            exceptions: {
                openAlerts,
                unresolvedSettlementItems,
                unmatchedInternalCollections: unmatchedInternal,
                integrationIssues: integrity.issueCount,
                deadPayoutJobs,
            },
            integrity,
            provenance: {
                ledgerEvents: ledgerEventCount,
                ledgerEntries: ledgerEntryCount,
                closedBy: stored?.closedByAccountId?.toString() ?? null,
                closedAt: stored?.closedAt?.toISOString() ?? null,
            },
        };
        return report;
    }
    async review(actorAccountId, periodKey) {
        const report = await this.report(periodKey);
        if (report.status === 'CLOSED')
            throw new ApiError('STATE_INVALID', 'Period is already closed');
        const period = await this.upsertPeriod(periodKey, report);
        const updated = await this.prisma.financialPeriod.update({
            where: { id: period.id },
            data: { status: 'REVIEWED', reviewedByAccountId: actorAccountId, reviewedAt: new Date() },
        });
        await this.audit(actorAccountId, 'FINANCIAL_PERIOD_REVIEWED', period.publicId, { periodKey });
        return { publicId: updated.publicId, periodKey, status: updated.status };
    }
    async close(actorAccountId, periodKey) {
        const report = await this.report(periodKey, { live: true });
        if (!report.trialBalance.balanced) {
            throw new ApiError('LEDGER_UNBALANCED', 'Trial balance does not balance — close refused');
        }
        const existing = await this.prisma.financialPeriod.findUnique({ where: { periodKey } });
        if (existing?.status === 'CLOSED') {
            const snapshot = existing.totals;
            const same = snapshot?.trialBalance?.debitPaise === report.trialBalance.debitPaise &&
                snapshot?.trialBalance?.creditPaise === report.trialBalance.creditPaise &&
                snapshot?.trialBalance?.closingSumPaise === report.trialBalance.closingSumPaise;
            if (same)
                return { publicId: existing.publicId, periodKey, status: 'CLOSED', idempotent: true };
            throw new ApiError('STATE_INVALID', 'This period was closed with different totals — a late posting needs review, not a re-close');
        }
        const period = await this.upsertPeriod(periodKey, report);
        const closedReport = { ...report, status: 'CLOSED', source: 'SNAPSHOT' };
        const updated = await this.prisma.financialPeriod.update({
            where: { id: period.id },
            data: {
                status: 'CLOSED',
                totals: closedReport,
                exceptions: report.exceptions,
                integrityStatus: report.integrity.status,
                closedByAccountId: actorAccountId,
                closedAt: new Date(),
            },
        });
        await this.audit(actorAccountId, 'FINANCIAL_PERIOD_CLOSED', period.publicId, {
            periodKey,
            debitPaise: report.trialBalance.debitPaise,
            creditPaise: report.trialBalance.creditPaise,
            integrity: report.integrity.status,
        });
        return { publicId: updated.publicId, periodKey, status: 'CLOSED', idempotent: false };
    }
    async list() {
        const rows = await this.prisma.financialPeriod.findMany({ orderBy: { periodKey: 'desc' }, take: 36 });
        return rows.map((row) => ({
            publicId: row.publicId,
            periodKey: row.periodKey,
            status: row.status,
            integrityStatus: row.integrityStatus,
            closedAt: row.closedAt?.toISOString() ?? null,
            reviewedAt: row.reviewedAt?.toISOString() ?? null,
        }));
    }
    async csv(periodKey) {
        const report = await this.report(periodKey);
        const lines = [
            `SWON financial period,${report.periodKey}`,
            `Period start (${report.timezone}),${report.startAt}`,
            `Period end exclusive (${report.timezone}),${report.endAt}`,
            `Generated at,${report.generatedAt}`,
            `Status,${report.status}`,
            `Source,${report.source}`,
            `Trial balance balanced,${report.trialBalance.balanced}`,
            '',
            'Account,Opening (paise),Debits (paise),Credits (paise),Closing (paise)',
            ...report.accounts.map((a) => `${a.accountCode},${a.openingPaise},${a.debitPaise},${a.creditPaise},${a.closingPaise}`),
            `TOTAL,0,${report.trialBalance.debitPaise},${report.trialBalance.creditPaise},${report.trialBalance.closingSumPaise}`,
            '',
            'Exceptions',
            `Open alerts,${report.exceptions.openAlerts}`,
            `Unresolved settlement items,${report.exceptions.unresolvedSettlementItems}`,
            `Dead payout jobs,${report.exceptions.deadPayoutJobs}`,
            `Integrity,${report.integrity.status} (${report.integrity.issueCount} issues)`,
        ];
        return lines.join('\n');
    }
    async overview(input = {}) {
        const range = {
            ...(input.from ? { gte: input.from } : {}),
            ...(input.to ? { lte: input.to } : {}),
        };
        const hasRange = Boolean(input.from || input.to);
        const [collections, refunds, payoutsByStatus, payoutsSum, payable, alerts, deadJobs, integrityRun] = await Promise.all([
            this.prisma.paymentTransaction.aggregate({
                where: { kind: 'COLLECTION', status: { in: ['PAID', 'REFUNDED'] }, ...(hasRange ? { paidAt: range } : {}) },
                _sum: { amountPaise: true, commissionPaise: true },
                _count: true,
            }),
            this.prisma.paymentRefund.aggregate({
                where: { status: 'SUCCEEDED', ...(hasRange ? { processedAt: range } : {}) },
                _sum: { amountPaise: true },
                _count: true,
            }),
            this.prisma.payout.groupBy({
                by: ['status'],
                ...(hasRange ? { where: { paidAt: range } } : {}),
                _count: { _all: true },
                _sum: { amountPaise: true },
            }),
            this.prisma.payout.aggregate({
                where: { status: 'PAID', ...(hasRange ? { paidAt: range } : {}) },
                _sum: { amountPaise: true },
            }),
            this.prisma.earning.aggregate({
                where: { status: { in: ['ELIGIBLE', 'APPROVED', 'PROCESSING'] } },
                _sum: { netPayablePaise: true },
                _count: true,
            }),
            this.prisma.opsAlert.findMany({ where: { status: 'OPEN' }, orderBy: { lastSeenAt: 'desc' }, take: 10 }),
            this.prisma.payoutJob.count({ where: { status: 'DEAD' } }),
            this.prisma.ledgerIntegrityRun.findFirst({ orderBy: { createdAt: 'desc' } }),
        ]);
        const balances = await this.prisma.ledgerEntry.groupBy({
            by: ['accountCode', 'direction'],
            _sum: { amountPaise: true },
        });
        const balance = (account) => {
            let value = 0n;
            for (const row of balances) {
                if (row.accountCode !== account)
                    continue;
                const amount = row._sum.amountPaise ?? 0n;
                value += row.direction === 'DEBIT' ? amount : -amount;
            }
            return value;
        };
        return {
            range: { from: input.from?.toISOString() ?? null, to: input.to?.toISOString() ?? null },
            collections: {
                count: collections._count,
                grossPaise: (collections._sum.amountPaise ?? 0n).toString(),
                commissionPaise: (collections._sum.commissionPaise ?? 0n).toString(),
            },
            refunds: { count: refunds._count, amountPaise: (refunds._sum.amountPaise ?? 0n).toString() },
            payouts: {
                totalPaise: (payoutsSum._sum.amountPaise ?? 0n).toString(),
                byStatus: payoutsByStatus.reduce((acc, row) => {
                    acc[row.status] = {
                        count: row._count._all,
                        paise: (row._sum.amountPaise ?? 0n).toString(),
                    };
                    return acc;
                }, {}),
            },
            workerPayable: {
                count: payable._count,
                paise: (payable._sum.netPayablePaise ?? 0n).toString(),
            },
            ledgerBalances: {
                clearingPaise: balance('PLATFORM_CLEARING').toString(),
                receivablesPaise: balance('EMPLOYER_RECEIVABLE').toString(),
                revenuePaise: (-balance('PLATFORM_REVENUE')).toString(),
                payablesPaise: (-balance('WORKER_PAYABLE')).toString(),
            },
            exceptions: {
                openAlerts: alerts.length,
                deadPayoutJobs: deadJobs,
                integrity: integrityRun
                    ? {
                        status: integrityRun.status,
                        issueCount: integrityRun.issueCount,
                        checkedAt: integrityRun.createdAt.toISOString(),
                    }
                    : null,
            },
            alerts: alerts.map((a) => ({
                code: a.code,
                severity: a.severity,
                summary: a.summary,
                occurrences: a.occurrences,
                lastSeenAt: a.lastSeenAt.toISOString(),
            })),
            disclaimer: 'Balances derive from posted ledger events; worker payable from earnings in ELIGIBLE/APPROVED/PROCESSING. Nothing here is a settled-cash or tax position.',
        };
    }
    async upsertPeriod(periodKey, report) {
        const { startAt, endAt } = this.periodBounds(periodKey);
        return this.prisma.financialPeriod.upsert({
            where: { periodKey },
            create: { periodKey, startAt, endAt, status: 'DRAFT', exceptions: report.exceptions },
            update: { exceptions: report.exceptions },
            select: { id: true, publicId: true },
        });
    }
    async audit(actorAccountId, action, entityPublicId, after) {
        await this.prisma.auditLog.create({
            data: {
                actorAccountId,
                actorRole: 'ADMIN',
                action,
                entityType: 'FINANCIAL_PERIOD',
                entityPublicId,
                afterJson: after,
            },
        });
    }
};
FinancialPeriodService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        LedgerIntegrityService])
], FinancialPeriodService);
export { FinancialPeriodService };
//# sourceMappingURL=financial-period.service.js.map