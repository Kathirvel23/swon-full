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
import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Roles, authOf } from '../common/guards.js';
import { ReferralsService } from './referrals.service.js';
let ReferralsController = class ReferralsController {
    referrals;
    constructor(referrals) {
        this.referrals = referrals;
    }
    async me(req) {
        return { data: await this.referrals.me(authOf(req).accountIdBig) };
    }
    async claim(req, body) {
        return { data: await this.referrals.claim(authOf(req).accountIdBig, body?.code ?? '') };
    }
};
__decorate([
    Get('me'),
    Roles('worker', 'employer'),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ReferralsController.prototype, "me", null);
__decorate([
    Post('claim'),
    Roles('worker', 'employer'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ReferralsController.prototype, "claim", null);
ReferralsController = __decorate([
    Controller('referrals'),
    __metadata("design:paramtypes", [ReferralsService])
], ReferralsController);
export { ReferralsController };
//# sourceMappingURL=referrals.controller.js.map