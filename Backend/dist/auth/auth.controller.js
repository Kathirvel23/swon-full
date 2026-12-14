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
import { Controller, Delete, Get, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { logoutInputSchema, msg91VerifyInputSchema, otpRequestInputSchema, otpVerifyOutputSchema, otpVerifyInputSchema, publicIdSchema, refreshInputSchema, } from '@workbridge/contracts';
import { z } from 'zod';
import { ApiError } from '../common/api-error.js';
import { authOf, Public } from '../common/guards.js';
import { ZodBody, ZodParams } from '../common/zod.js';
import { AuthService } from './auth.service.js';
const publicIdParamSchema = z.object({ publicId: publicIdSchema });
const adminLoginInputSchema = z.object({
    username: z.string().trim().min(1).max(64),
    password: z.string().min(1).max(200),
});
let AuthController = class AuthController {
    auth;
    config;
    constructor(auth, config) {
        this.auth = auth;
        this.config = config;
    }
    async requestOtp(body, req) {
        const out = await this.auth.requestOtp(body.phone, {
            ip: req.ip ?? null,
            userAgent: req.headers['user-agent'] ?? null,
        }, body.channel ?? 'sms');
        const sim = this.config.get('otp.sim') === true;
        const data = sim ? out : { ...out, devCode: undefined };
        if (!sim)
            delete data.devCode;
        return { data };
    }
    async consoleLogin(req) {
        const secret = req.headers['x-console-secret'];
        if (req.headers['x-requested-with'] !== 'swon-admin') {
            throw new ApiError('UNAUTHENTICATED', 'Console sign-in is not allowed from this entry point');
        }
        const out = await this.auth.consoleLogin(typeof secret === 'string' ? secret : null, {
            ip: req.ip ?? null,
            userAgent: req.headers['user-agent'] ?? null,
            requestId: req.requestId ?? null,
        });
        return { data: out };
    }
    async adminLogin(body, req) {
        const out = await this.auth.adminLogin(body.username, body.password, {
            ip: req.ip ?? null,
            userAgent: req.headers['user-agent'] ?? null,
            requestId: req.requestId ?? null,
        });
        return { data: otpVerifyOutputSchema.parse(out) };
    }
    async verifyOtp(body, req) {
        const out = await this.auth.verifyOtp(body.challengeId, body.code, {
            ip: req.ip ?? null,
            userAgent: req.headers['user-agent'] ?? null,
            requestId: req.requestId ?? null,
        });
        return { data: otpVerifyOutputSchema.parse(out) };
    }
    async verifyMsg91(body, req) {
        const out = await this.auth.verifyMsg91(body.accessToken, {
            ip: req.ip ?? null,
            userAgent: req.headers['user-agent'] ?? null,
            requestId: req.requestId ?? null,
        });
        return { data: otpVerifyOutputSchema.parse(out) };
    }
    async refresh(body, req) {
        const out = await this.auth.refresh(body.refreshToken, {
            ip: req.ip ?? null,
            userAgent: req.headers['user-agent'] ?? null,
        });
        return { data: out };
    }
    async logout(body, req) {
        const auth = authOf(req);
        return { data: await this.auth.logout(body, auth) };
    }
    async listSessions(req) {
        const auth = authOf(req);
        return { data: { sessions: await this.auth.listSessions(auth.accountId, auth.sessionId) } };
    }
    async revokeSession(params, req) {
        const auth = authOf(req);
        return { data: await this.auth.revokeSession(auth.accountId, params.publicId) };
    }
};
__decorate([
    Public(),
    Post('otp/request'),
    __param(0, ZodBody(otpRequestInputSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "requestOtp", null);
__decorate([
    Public(),
    Post('admin/console-login'),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "consoleLogin", null);
__decorate([
    Public(),
    Post('admin/login'),
    __param(0, ZodBody(adminLoginInputSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "adminLogin", null);
__decorate([
    Public(),
    Post('otp/verify'),
    __param(0, ZodBody(otpVerifyInputSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "verifyOtp", null);
__decorate([
    Public(),
    Post('msg91/verify'),
    __param(0, ZodBody(msg91VerifyInputSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "verifyMsg91", null);
__decorate([
    Public(),
    Post('refresh'),
    __param(0, ZodBody(refreshInputSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "refresh", null);
__decorate([
    Post('logout'),
    __param(0, ZodBody(logoutInputSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
__decorate([
    Get('sessions'),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "listSessions", null);
__decorate([
    Delete('sessions/:publicId'),
    __param(0, ZodParams(publicIdParamSchema)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "revokeSession", null);
AuthController = __decorate([
    Controller('auth'),
    __metadata("design:paramtypes", [AuthService,
        ConfigService])
], AuthController);
export { AuthController };
//# sourceMappingURL=auth.controller.js.map