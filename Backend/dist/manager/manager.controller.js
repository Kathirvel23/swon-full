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
import { Body, Controller, Delete, Get, Param, Post, Req } from '@nestjs/common';
import { Roles, authOf } from '../common/guards.js';
import { ManagerService } from './manager.service.js';
let ManagerController = class ManagerController {
    managers;
    constructor(managers) {
        this.managers = managers;
    }
    async invite(req, body) {
        return { data: await this.managers.invite(authOf(req).accountIdBig, body.jobPublicId, body) };
    }
    async mine(req) {
        return { data: await this.managers.mine(authOf(req).accountIdBig) };
    }
    async revoke(req, publicId) {
        return { data: await this.managers.revoke(authOf(req).accountIdBig, publicId) };
    }
};
__decorate([
    Post('invites'),
    Roles('employer', 'admin'),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ManagerController.prototype, "invite", null);
__decorate([
    Get('my-jobs'),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ManagerController.prototype, "mine", null);
__decorate([
    Delete('invites/:publicId'),
    Roles('employer', 'admin'),
    __param(0, Req()),
    __param(1, Param('publicId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ManagerController.prototype, "revoke", null);
ManagerController = __decorate([
    Controller('manager'),
    __metadata("design:paramtypes", [ManagerService])
], ManagerController);
export { ManagerController };
//# sourceMappingURL=manager.controller.js.map