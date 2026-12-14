var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
let RunLockService = class RunLockService {
    prisma;
    logger = new Logger('RunLock');
    constructor(prisma) {
        this.prisma = prisma;
    }
    async acquire(name, holder, staleMs = 30 * 60_000) {
        try {
            await this.prisma.opsRunLock.create({ data: { name, lockedAt: new Date(), holder } });
            return true;
        }
        catch (e) {
            if (e.code !== 'P2002')
                throw e;
            const existing = await this.prisma.opsRunLock.findUnique({ where: { name } });
            if (existing && Date.now() - existing.lockedAt.getTime() > staleMs) {
                const { count } = await this.prisma.opsRunLock.deleteMany({
                    where: { name, lockedAt: existing.lockedAt },
                });
                if (count === 1) {
                    this.logger.warn(`reclaimed stale lock ${name} held by ${existing.holder ?? 'unknown'}`);
                    return this.acquire(name, holder, staleMs);
                }
            }
            this.logger.warn(`lock ${name} is held${existing?.holder ? ` by ${existing.holder}` : ''} — skipping`);
            return false;
        }
    }
    async release(name) {
        await this.prisma.opsRunLock.deleteMany({ where: { name } });
    }
};
RunLockService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], RunLockService);
export { RunLockService };
//# sourceMappingURL=ops-run-lock.service.js.map