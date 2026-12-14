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
import { Body, Controller, Get, Headers, Param, Post, Query, Req } from '@nestjs/common';
import { approveEarningsSchema, markPaidSchema, paymentOrderCreateSchema, } from '@workbridge/contracts';
import { Public, Roles, authOf } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { PaymentsService } from './payments.service.js';
import { Phase1PaymentsService } from './phase1-payments.service.js';
let PaymentsController = class PaymentsController {
    payments;
    phase1;
    constructor(payments, phase1) {
        this.payments = payments;
        this.phase1 = phase1;
    }
    my(req, query) {
        return this.payments.myEarnings(authOf(req).accountIdBig, {
            cursor: query.cursor,
            limit: Math.min(Math.max(Number(query.limit) || 20, 1), 50),
            status: query.status,
        });
    }
    forJob(req, publicId, query) {
        return this.payments.jobEarnings(authOf(req).accountIdBig, publicId, {
            cursor: query.cursor,
            limit: Math.min(Math.max(Number(query.limit) || 20, 1), 50),
            status: query.status,
        });
    }
    async approve(req, body, key) {
        return { data: await this.payments.approve(authOf(req).accountIdBig, body, key) };
    }
    async paid(req, body, key) {
        return { data: await this.payments.markPaid(authOf(req).accountIdBig, body, key) };
    }
    async preview(req, jobPublicId) {
        if (!jobPublicId) {
            return { error: { code: 'VALIDATION_FAILED', message: 'jobPublicId is required' } };
        }
        return { data: await this.phase1.previewCollection(authOf(req).accountIdBig, jobPublicId) };
    }
    async createOrder(req, body, key) {
        return { data: await this.phase1.createCollection(authOf(req).accountIdBig, body, key) };
    }
    async order(req, publicId) {
        return { data: await this.phase1.employerOrder(authOf(req).accountIdBig, publicId) };
    }
    async mockConfirm(req, publicId) {
        return { data: await this.phase1.mockConfirm(authOf(req).accountIdBig, publicId) };
    }
    async payouts(req, status) {
        return { data: await this.phase1.myPayouts(authOf(req).accountIdBig, status) };
    }
    async webhook(provider, headers, req, body) {
        const raw = req.rawBody ? req.rawBody.toString('utf8') : body;
        return this.phase1.applyWebhookEvent(provider, headers, raw);
    }
};
__decorate([
    Get('earnings'),
    Roles('worker'),
    __param(0, Req()),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "my", null);
__decorate([
    Get('jobs/:publicId/earnings'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __param(2, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "forJob", null);
__decorate([
    Post('earnings/approve'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, ZodBody(approveEarningsSchema)),
    __param(2, Headers('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "approve", null);
__decorate([
    Post('earnings/mark-paid'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, ZodBody(markPaidSchema)),
    __param(2, Headers('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "paid", null);
__decorate([
    Get('payments/orders/preview'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, Query('jobPublicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "preview", null);
__decorate([
    Post('payments/orders'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, ZodBody(paymentOrderCreateSchema)),
    __param(2, Headers('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "createOrder", null);
__decorate([
    Get('payments/orders/:publicId'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "order", null);
__decorate([
    Post('payments/orders/:publicId/mock-confirm'),
    Roles('employer'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "mockConfirm", null);
__decorate([
    Get('payments/payouts'),
    Roles('worker'),
    __param(0, Req()),
    __param(1, Query('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "payouts", null);
__decorate([
    Public(),
    Post('payments/webhook/:provider'),
    __param(0, Param('provider')),
    __param(1, Headers()),
    __param(2, Req()),
    __param(3, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "webhook", null);
PaymentsController = __decorate([
    Controller(),
    __metadata("design:paramtypes", [PaymentsService,
        Phase1PaymentsService])
], PaymentsController);
export { PaymentsController };
//# sourceMappingURL=payments.controller.js.map