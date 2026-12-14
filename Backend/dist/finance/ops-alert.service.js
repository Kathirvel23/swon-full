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
let OpsAlertService = class OpsAlertService {
    prisma;
    logger = new Logger('OpsAlert');
    constructor(prisma) {
        this.prisma = prisma;
    }
    async raise(input) {
        const severity = input.severity ?? 'HIGH';
        const existing = await this.prisma.opsAlert.findUnique({ where: { dedupeKey: input.dedupeKey } });
        if (!existing) {
            const created = await this.prisma.opsAlert.create({
                data: {
                    dedupeKey: input.dedupeKey,
                    code: input.code,
                    severity,
                    status: 'OPEN',
                    summary: input.summary.slice(0, 255),
                    payload: (input.payload ?? null),
                    notifiedAt: new Date(),
                },
                select: { publicId: true },
            });
            this.logger.error(`ALERT ${severity} ${input.code}: ${input.summary}`);
            return { notified: true, publicId: created.publicId };
        }
        if (existing.status === 'OPEN') {
            await this.prisma.opsAlert.update({
                where: { id: existing.id },
                data: {
                    occurrences: { increment: 1 },
                    lastSeenAt: new Date(),
                    summary: input.summary.slice(0, 255),
                    payload: (input.payload ?? existing.payload),
                },
            });
            return { notified: false, publicId: existing.publicId };
        }
        await this.prisma.opsAlert.update({
            where: { id: existing.id },
            data: {
                status: 'OPEN',
                severity,
                summary: input.summary.slice(0, 255),
                payload: (input.payload ?? null),
                occurrences: 1,
                firstSeenAt: new Date(),
                lastSeenAt: new Date(),
                notifiedAt: new Date(),
                resolvedAt: null,
            },
        });
        this.logger.error(`ALERT re-opened ${input.code}: ${input.summary}`);
        return { notified: true, publicId: existing.publicId };
    }
    async resolveClear(activeCodes, codePrefix) {
        const open = await this.prisma.opsAlert.findMany({
            where: { status: 'OPEN', ...(codePrefix ? { code: { startsWith: codePrefix } } : {}) },
            select: { id: true, code: true },
        });
        const stale = open.filter((a) => !activeCodes.includes(a.code));
        if (stale.length === 0)
            return 0;
        const { count } = await this.prisma.opsAlert.updateMany({
            where: { id: { in: stale.map((a) => a.id) } },
            data: { status: 'RESOLVED', resolvedAt: new Date() },
        });
        this.logger.log(`resolved ${count} alert(s): ${stale.map((a) => a.code).join(', ')}`);
        return count;
    }
    async list(status) {
        const rows = await this.prisma.opsAlert.findMany({
            where: status ? { status } : {},
            orderBy: [{ status: 'asc' }, { lastSeenAt: 'desc' }],
            take: 100,
        });
        return rows.map((row) => ({
            publicId: row.publicId,
            code: row.code,
            severity: row.severity,
            status: row.status,
            summary: row.summary,
            occurrences: row.occurrences,
            firstSeenAt: row.firstSeenAt.toISOString(),
            lastSeenAt: row.lastSeenAt.toISOString(),
            resolvedAt: row.resolvedAt?.toISOString() ?? null,
            payload: row.payload,
        }));
    }
};
OpsAlertService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], OpsAlertService);
export { OpsAlertService };
//# sourceMappingURL=ops-alert.service.js.map