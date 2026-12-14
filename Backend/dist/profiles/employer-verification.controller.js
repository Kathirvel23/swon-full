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
import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { employerVerificationDecisionSchema, msmeSubmitSchema, } from '@workbridge/contracts';
import { authOf, Roles } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { EmployerVerificationService } from './employer-verification.service.js';
let EmployerVerificationController = class EmployerVerificationController {
    verification;
    constructor(verification) {
        this.verification = verification;
    }
    requestId(req) {
        return req.requestId ?? null;
    }
    async status(req) {
        const auth = authOf(req);
        return { data: await this.verification.status(auth.accountIdBig) };
    }
    async submitMsme(body, req) {
        const auth = authOf(req);
        return { data: await this.verification.submitMsme(auth.accountIdBig, body) };
    }
};
__decorate([
    Get(),
    Roles('employer'),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EmployerVerificationController.prototype, "status", null);
__decorate([
    Post('msme'),
    Roles('employer'),
    __param(0, ZodBody(msmeSubmitSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], EmployerVerificationController.prototype, "submitMsme", null);
EmployerVerificationController = __decorate([
    Controller('employer/verification'),
    __metadata("design:paramtypes", [EmployerVerificationService])
], EmployerVerificationController);
export { EmployerVerificationController };
let AdminEmployerVerificationController = class AdminEmployerVerificationController {
    verification;
    constructor(verification) {
        this.verification = verification;
    }
    requestId(req) {
        return req.requestId ?? null;
    }
    async queue() {
        return { data: await this.verification.adminQueue() };
    }
    async decide(publicId, body, req) {
        const auth = authOf(req);
        return {
            data: await this.verification.adminDecide(auth.accountIdBig, publicId, body, {
                ip: req.ip,
                requestId: this.requestId(req),
            }),
        };
    }
};
__decorate([
    Get(),
    Roles('admin'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminEmployerVerificationController.prototype, "queue", null);
__decorate([
    Post(':publicId/decision'),
    Roles('admin'),
    __param(0, Param('publicId')),
    __param(1, ZodBody(employerVerificationDecisionSchema)),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], AdminEmployerVerificationController.prototype, "decide", null);
AdminEmployerVerificationController = __decorate([
    Controller('admin/employer-verification'),
    __metadata("design:paramtypes", [EmployerVerificationService])
], AdminEmployerVerificationController);
export { AdminEmployerVerificationController };
//# sourceMappingURL=employer-verification.controller.js.map