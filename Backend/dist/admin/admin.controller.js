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
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, Req } from '@nestjs/common';
import { Roles, authOf } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { roleChangeDecisionSchema } from '@workbridge/contracts';
import { AdminService } from './admin.service.js';
let AdminController = class AdminController {
    admin;
    constructor(admin) {
        this.admin = admin;
    }
    caller(req) {
        const auth = authOf(req);
        return { accountId: auth.accountIdBig, role: auth.role };
    }
    async stats() {
        return { data: await this.admin.stats() };
    }
    async audit(limit, offset, action, entityType, entityPublicId) {
        return this.admin.auditList({ limit, offset, action, entityType, entityPublicId });
    }
    async accounts(query, status, role) {
        return { data: await this.admin.searchAccounts(query, status, role) };
    }
    async exportAccounts(query, status, role) {
        return { data: await this.admin.exportAccountsCsv(query, status, role) };
    }
    async bulkDelete(req, body) {
        return { data: await this.admin.bulkDeleteAccounts(this.caller(req), body?.publicIds) };
    }
    async analytics(days) {
        return { data: await this.admin.analyticsOverview(days) };
    }
    async trustSignals() {
        return { data: await this.admin.trustSignals() };
    }
    async dismissSignal(req, body) {
        return { data: await this.admin.dismissSignal(this.caller(req), { kind: body?.kind ?? '', publicId: body?.publicId ?? '', note: body?.note }) };
    }
    async broadcastPreview(body) {
        return { data: await this.admin.broadcastPreview(body ?? {}) };
    }
    async broadcast(req, body) {
        return { data: await this.admin.broadcast(this.caller(req), (body ?? {})) };
    }
    async accountDetail(publicId) {
        return { data: await this.admin.accountDetail(publicId) };
    }
    async sanction(req, publicId, body) {
        return { data: await this.admin.sanction(this.caller(req), publicId, body) };
    }
    async deleteAccount(req, publicId) {
        return { data: await this.admin.resetAccount(this.caller(req), publicId) };
    }
    async jobs(status, hidden, query) {
        return { data: await this.admin.jobsList({ status, hidden, query }) };
    }
    async hide(req, publicId, body) {
        return { data: await this.admin.hideJob(this.caller(req), publicId, body.reason ?? '') };
    }
    async restore(req, publicId) {
        return { data: await this.admin.restoreJob(this.caller(req), publicId) };
    }
    async payments() {
        return { data: await this.admin.paymentsOverview() };
    }
    async releaseHold(req, publicId, body) {
        return { data: await this.admin.releaseHold(this.caller(req), publicId, body.reason ?? '') };
    }
    async config() {
        return { data: await this.admin.configList() };
    }
    async paymentOrders(limit, offset, status, jobPublicId, reference, from, to) {
        return this.admin.paymentsOrders({
            limit: Number(limit) || undefined,
            offset: Number(offset) || undefined,
            status,
            jobPublicId,
            reference,
            from,
            to,
        });
    }
    async paymentOrder(publicId) {
        return { data: await this.admin.paymentOrderDetail(publicId) };
    }
    async refundOrder(req, publicId, body) {
        return { data: await this.admin.refundOrder(this.caller(req), publicId, body.reason ?? '') };
    }
    async paymentPayouts(limit, offset, status, jobPublicId) {
        return this.admin.paymentsPayouts({
            limit: Number(limit) || undefined,
            offset: Number(offset) || undefined,
            status,
            jobPublicId,
        });
    }
    async retryPayout(req, publicId) {
        return { data: await this.admin.retryPayout(this.caller(req), publicId) };
    }
    async failPayout(req, publicId, body) {
        return { data: await this.admin.forceFailPayout(this.caller(req), publicId, body.reason ?? '') };
    }
    async reversePayout(req, publicId, body) {
        return { data: await this.admin.reversePayout(this.caller(req), publicId, body.reason ?? '') };
    }
    async payoutJobs(status, limit) {
        return this.admin.payoutJobs(status, Number(limit) || undefined);
    }
    async pausePayouts(req, body) {
        return {
            data: await this.admin.setPayoutPause(this.caller(req), body.paused === true, body.reason ?? ''),
        };
    }
    async reconcilePayout(req, publicId) {
        return { data: await this.admin.reconcilePayout(this.caller(req), publicId) };
    }
    async reconcileRefund(req, publicId) {
        return { data: await this.admin.reconcileRefundOrder(this.caller(req), publicId) };
    }
    async configSet(req, key, body) {
        return { data: await this.admin.configSet(this.caller(req), key, body.value) };
    }
    async roleChanges() {
        return { data: await this.admin.roleChangeQueue() };
    }
    async decideRoleChange(req, publicId, body) {
        return { data: await this.admin.decideRoleChange(this.caller(req), publicId, body) };
    }
};
__decorate([
    Get('stats'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "stats", null);
__decorate([
    Get('audit'),
    Roles('admin'),
    __param(0, Query('limit')),
    __param(1, Query('offset')),
    __param(2, Query('action')),
    __param(3, Query('entityType')),
    __param(4, Query('entityPublicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "audit", null);
__decorate([
    Get('accounts'),
    Roles('admin'),
    __param(0, Query('query')),
    __param(1, Query('status')),
    __param(2, Query('role')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "accounts", null);
__decorate([
    Get('accounts/export'),
    Roles('admin'),
    __param(0, Query('query')),
    __param(1, Query('status')),
    __param(2, Query('role')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "exportAccounts", null);
__decorate([
    Post('accounts/bulk-delete'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "bulkDelete", null);
__decorate([
    Get('analytics/overview'),
    Roles('admin'),
    __param(0, Query('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "analytics", null);
__decorate([
    Get('trust/signals'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "trustSignals", null);
__decorate([
    Post('trust/dismiss'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "dismissSignal", null);
__decorate([
    Post('notifications/broadcast/preview'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "broadcastPreview", null);
__decorate([
    Post('notifications/broadcast'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "broadcast", null);
__decorate([
    Get('accounts/:publicId'),
    Roles('admin'),
    __param(0, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "accountDetail", null);
__decorate([
    Post('accounts/:publicId/sanctions'),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "sanction", null);
__decorate([
    Delete('accounts/:publicId'),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "deleteAccount", null);
__decorate([
    Get('jobs'),
    Roles('admin'),
    __param(0, Query('status')),
    __param(1, Query('hidden')),
    __param(2, Query('query')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "jobs", null);
__decorate([
    Post('jobs/:publicId/hide'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "hide", null);
__decorate([
    Post('jobs/:publicId/restore'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "restore", null);
__decorate([
    Get('payments/overview'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "payments", null);
__decorate([
    Post('payments/earnings/:publicId/release-hold'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "releaseHold", null);
__decorate([
    Get('config'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "config", null);
__decorate([
    Get('payments/orders'),
    Roles('admin'),
    __param(0, Query('limit')),
    __param(1, Query('offset')),
    __param(2, Query('status')),
    __param(3, Query('jobPublicId')),
    __param(4, Query('reference')),
    __param(5, Query('from')),
    __param(6, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "paymentOrders", null);
__decorate([
    Get('payments/orders/:publicId'),
    Roles('admin'),
    __param(0, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "paymentOrder", null);
__decorate([
    Post('payments/orders/:publicId/refund'),
    HttpCode(201),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "refundOrder", null);
__decorate([
    Get('payments/payouts'),
    Roles('admin'),
    __param(0, Query('limit')),
    __param(1, Query('offset')),
    __param(2, Query('status')),
    __param(3, Query('jobPublicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "paymentPayouts", null);
__decorate([
    Post('payments/payouts/:publicId/retry'),
    HttpCode(201),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "retryPayout", null);
__decorate([
    Post('payments/payouts/:publicId/fail'),
    HttpCode(201),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "failPayout", null);
__decorate([
    Post('payments/payouts/:publicId/reverse'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "reversePayout", null);
__decorate([
    Get('payments/payout-jobs'),
    Roles('admin'),
    __param(0, Query('status')),
    __param(1, Query('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "payoutJobs", null);
__decorate([
    Post('payments/payouts/pause'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "pausePayouts", null);
__decorate([
    Post('payments/payouts/:publicId/reconcile'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "reconcilePayout", null);
__decorate([
    Post('payments/orders/:publicId/refund/reconcile'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "reconcileRefund", null);
__decorate([
    Put('config/:key'),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('key')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "configSet", null);
__decorate([
    Get('role-changes'),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "roleChanges", null);
__decorate([
    Post('role-changes/:publicId/decide'),
    HttpCode(200),
    Roles('admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, ZodBody(roleChangeDecisionSchema)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "decideRoleChange", null);
AdminController = __decorate([
    Controller('admin'),
    __metadata("design:paramtypes", [AdminService])
], AdminController);
export { AdminController };
//# sourceMappingURL=admin.controller.js.map