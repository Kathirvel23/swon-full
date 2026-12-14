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
import { Controller, Get, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';
const DB_PROBE_TIMEOUT_MS = 3000;
let HealthController = class HealthController {
    prisma;
    config;
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
    }
    async getHealth(res) {
        const startedAt = Date.now();
        const dbUp = await this.isDatabaseReachable();
        const dbLatencyMs = dbUp ? Date.now() - startedAt : null;
        res.status(dbUp ? 200 : 503);
        const provider = this.config.get('payments.provider') ?? 'disabled';
        const paymentsLive = provider !== 'disabled';
        const payoutsLive = paymentsLive && this.config.get('payments.payoutsEnabled') === true;
        return {
            data: {
                status: dbUp ? 'ok' : 'degraded',
                service: 'workbridge-api',
                timestamp: new Date().toISOString(),
                db: dbUp ? 'up' : 'down',
                dbLatencyMs,
                uptimeSec: Math.round(process.uptime()),
                capabilities: { paymentsLive, payoutsLive, paymentProvider: provider },
            },
        };
    }
    async isDatabaseReachable() {
        const probe = this.prisma.$queryRaw `SELECT 1`;
        probe.catch(() => undefined);
        let timer;
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('database health probe timed out')), DB_PROBE_TIMEOUT_MS);
        });
        try {
            await Promise.race([probe, timeout]);
            return true;
        }
        catch {
            return false;
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
};
__decorate([
    Public(),
    Get('health'),
    __param(0, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "getHealth", null);
HealthController = __decorate([
    SkipThrottle(),
    Controller(),
    __metadata("design:paramtypes", [PrismaService,
        ConfigService])
], HealthController);
export { HealthController };
//# sourceMappingURL=health.controller.js.map