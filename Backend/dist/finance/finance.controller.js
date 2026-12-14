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
import { Body, Controller, Get, HttpCode, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { Roles, authOf } from '../common/guards.js';
import { AdjustmentService } from '../ledger/adjustment.service.js';
import { LedgerBackfillService } from '../ledger/ledger-backfill.service.js';
import { LedgerIntegrityService } from '../ledger/ledger-integrity.service.js';
import { LedgerService } from '../ledger/ledger.service.js';
import { SettlementService } from '../reconciliation/settlement.service.js';
import { FinancialPeriodService } from './financial-period.service.js';
import { OpsAlertService } from './ops-alert.service.js';
let FinanceController = class FinanceController {
    ledger;
    integrity;
    backfill;
    settlements;
    adjustments;
    periods;
    alerts;
    constructor(ledger, integrity, backfill, settlements, adjustments, periods, alerts) {
        this.ledger = ledger;
        this.integrity = integrity;
        this.backfill = backfill;
        this.settlements = settlements;
        this.adjustments = adjustments;
        this.periods = periods;
        this.alerts = alerts;
    }
    async listLedger(reference, eventType, account, from, to, limit, offset) {
        return this.ledger.listEvents({
            reference,
            eventType,
            account,
            from: parseDate(from),
            to: parseDate(to),
            limit: Number(limit) || undefined,
            offset: Number(offset) || undefined,
        });
    }
    async getLedgerEvent(publicId) {
        return { data: await this.ledger.getEvent(publicId) };
    }
    async latestIntegrity() {
        return { data: await this.integrity.latest() };
    }
    async runIntegrity(req, body = {}) {
        const auth = authOf(req);
        return {
            data: await this.integrity.run({
                dryRun: body.dryRun !== false,
                from: parseDate(body.from),
                to: parseDate(body.to),
                actorAccountId: auth.accountIdBig,
                source: 'CRON',
            }),
        };
    }
    async runBackfill(body = {}) {
        return {
            data: await this.backfill.backfill({ dryRun: body.dryRun !== false, limit: body.limit }),
        };
    }
    async importSettlement(req, body) {
        const auth = authOf(req);
        const provider = (body.provider ?? '').trim();
        const csv = body.csv ?? '';
        if (!provider)
            throw new ApiError('VALIDATION_FAILED', 'provider is required');
        if (csv.length < 20)
            throw new ApiError('VALIDATION_FAILED', 'csv payload is required');
        return {
            data: await this.settlements.importSettlement({
                provider,
                csv,
                fileName: body.fileName,
                actorAccountId: auth.accountIdBig,
            }),
        };
    }
    async reconciliationSummary(from, to) {
        return { data: await this.settlements.summary({ from: parseDate(from), to: parseDate(to) }) };
    }
    async reconciliationItems(status, batch, limit, offset) {
        return this.settlements.listItems({
            status,
            batchPublicId: batch,
            limit: Number(limit) || undefined,
            offset: Number(offset) || undefined,
        });
    }
    async reconciliationItem(publicId) {
        return { data: await this.settlements.getItem(publicId) };
    }
    async resolveItem(req, publicId, body) {
        const auth = authOf(req);
        return {
            data: await this.settlements.resolve(auth.accountIdBig, publicId, {
                resolution: body.resolution ?? '',
                note: body.note ?? '',
            }),
        };
    }
    async overview(from, to) {
        return { data: await this.periods.overview({ from: parseDate(from), to: parseDate(to) }) };
    }
    async listPeriods() {
        return { data: await this.periods.list() };
    }
    async period(periodKey, live) {
        return { data: await this.periods.report(periodKey, { live: live === 'true' }) };
    }
    async periodCsv(periodKey) {
        return this.periods.csv(periodKey);
    }
    async reviewPeriod(req, periodKey) {
        return { data: await this.periods.review(authOf(req).accountIdBig, periodKey) };
    }
    async closePeriod(req, periodKey) {
        return { data: await this.periods.close(authOf(req).accountIdBig, periodKey) };
    }
    async listAdjustments(status) {
        return { data: await this.adjustments.list(status) };
    }
    async requestAdjustment(req, body) {
        return {
            data: await this.adjustments.request(authOf(req).accountIdBig, {
                type: body.type ?? '',
                amountPaise: body.amountPaise ?? '0',
                referenceType: body.referenceType,
                referencePublicId: body.referencePublicId ?? '',
                reason: body.reason ?? '',
                idempotencyKey: body.idempotencyKey ?? '',
            }),
        };
    }
    async approveAdjustment(req, publicId, body = {}) {
        return { data: await this.adjustments.approve(authOf(req).accountIdBig, publicId, body.note ?? '') };
    }
    async rejectAdjustment(req, publicId, body = {}) {
        return { data: await this.adjustments.reject(authOf(req).accountIdBig, publicId, body.note ?? '') };
    }
    async reverseAdjustment(req, publicId, body = {}) {
        return { data: await this.adjustments.reverse(authOf(req).accountIdBig, publicId, body.reason ?? '') };
    }
    async opsAlerts(status) {
        return { data: await this.alerts.list(status) };
    }
    async schedule() {
        return {
            data: {
                mode: 'external',
                note: 'Run POST /admin/ledger-integrity/check { dryRun: false } from cron on the API host; the API process itself does not schedule it.',
                expectedCron: '15 2 * * * (IST)',
            },
        };
    }
};
__decorate([
    Get('ledger'),
    Roles('admin'),
    __param(0, Query('reference')),
    __param(1, Query('eventType')),
    __param(2, Query('account')),
    __param(3, Query('from')),
    __param(4, Query('to')),
    __param(5, Query('limit')),
    __param(6, Query('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "listLedger", null);
__decorate([
    Get('ledger/:publicId'),
    Roles('admin'),
    __param(0, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "getLedgerEvent", null);
__decorate([
    Get('ledger-integrity/latest'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "latestIntegrity", null);
__decorate([
    Post('ledger-integrity/check'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "runIntegrity", null);
__decorate([
    Post('ledger-backfill'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "runBackfill", null);
__decorate([
    Post('reconciliation/imports'),
    HttpCode(201),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "importSettlement", null);
__decorate([
    Get('reconciliation/summary'),
    Roles('admin'),
    __param(0, Query('from')),
    __param(1, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "reconciliationSummary", null);
__decorate([
    Get('reconciliation/items'),
    Roles('admin'),
    __param(0, Query('status')),
    __param(1, Query('batch')),
    __param(2, Query('limit')),
    __param(3, Query('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "reconciliationItems", null);
__decorate([
    Get('reconciliation/items/:publicId'),
    Roles('admin'),
    __param(0, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "reconciliationItem", null);
__decorate([
    Post('reconciliation/items/:publicId/resolve'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "resolveItem", null);
__decorate([
    Get('finance/overview'),
    Roles('admin'),
    __param(0, Query('from')),
    __param(1, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "overview", null);
__decorate([
    Get('periods'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "listPeriods", null);
__decorate([
    Get('periods/:periodKey'),
    Roles('admin'),
    __param(0, Param('periodKey')),
    __param(1, Query('live')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "period", null);
__decorate([
    Get('periods/:periodKey/export.csv'),
    Roles('admin'),
    __param(0, Param('periodKey')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "periodCsv", null);
__decorate([
    Post('periods/:periodKey/review'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('periodKey')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "reviewPeriod", null);
__decorate([
    Post('periods/:periodKey/close'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('periodKey')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "closePeriod", null);
__decorate([
    Get('adjustments'),
    Roles('admin'),
    __param(0, Query('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "listAdjustments", null);
__decorate([
    Post('adjustments'),
    HttpCode(201),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "requestAdjustment", null);
__decorate([
    Post('adjustments/:publicId/approve'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "approveAdjustment", null);
__decorate([
    Post('adjustments/:publicId/reject'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "rejectAdjustment", null);
__decorate([
    Post('adjustments/:publicId/reverse'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "reverseAdjustment", null);
__decorate([
    Get('ops-alerts'),
    Roles('admin'),
    __param(0, Query('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "opsAlerts", null);
__decorate([
    Get('ledger-integrity/schedule'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "schedule", null);
FinanceController = __decorate([
    Controller('admin'),
    __metadata("design:paramtypes", [LedgerService,
        LedgerIntegrityService,
        LedgerBackfillService,
        SettlementService,
        AdjustmentService,
        FinancialPeriodService,
        OpsAlertService])
], FinanceController);
export { FinanceController };
function parseDate(raw) {
    if (!raw)
        return undefined;
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        throw new ApiError('VALIDATION_FAILED', `Invalid date filter: ${raw}`);
    }
    return parsed;
}
//# sourceMappingURL=finance.controller.js.map