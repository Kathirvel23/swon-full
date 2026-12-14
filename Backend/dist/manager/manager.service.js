var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ManagerService_1;
import { Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
let ManagerService = ManagerService_1 = class ManagerService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    static tail(phone) {
        return (phone ?? '').replace(/\D/g, '').slice(-10);
    }
    async invite(accountId, jobPublicId, input) {
        const phone = ManagerService_1.tail(input.phone);
        if (phone.length !== 10)
            throw new ApiError('VALIDATION_FAILED', 'Enter a 10-digit mobile number');
        const name = (input.name ?? '').trim();
        if (name.length < 2)
            throw new ApiError('VALIDATION_FAILED', 'Enter the supervisor name');
        const profile = await this.prisma.employerProfile.findUnique({ where: { accountId } });
        if (!profile)
            throw new ApiError('PROFILE_INCOMPLETE', 'Complete your organisation profile first');
        const job = await this.prisma.job.findUnique({
            where: { publicId: jobPublicId },
            select: { id: true, publicId: true, title: true, employerProfileId: true },
        });
        if (!job || job.employerProfileId !== profile.id)
            throw new ApiError('NOT_FOUND', 'Job not found');
        const row = await this.prisma.jobManager.upsert({
            where: { jobId_phone: { jobId: job.id, phone } },
            create: { jobId: job.id, phone, name, invitedByAccountId: accountId },
            update: { name, revokedAt: null, invitedByAccountId: accountId },
        });
        const existing = await this.prisma.account.findFirst({
            where: { phone: { endsWith: phone } },
            select: { id: true },
        });
        if (existing) {
            await this.prisma.jobManager.update({ where: { id: row.id }, data: { accountId: existing.id } });
        }
        return {
            manager: {
                publicId: row.publicId,
                name: row.name,
                phone: row.phone,
                jobPublicId: job.publicId,
                jobTitle: job.title,
                linked: Boolean(existing),
            },
        };
    }
    async mine(accountId) {
        const links = await this.prisma.jobManager.findMany({
            where: { accountId, revokedAt: null },
            orderBy: { createdAt: 'desc' },
            include: {
                job: {
                    select: {
                        publicId: true,
                        title: true,
                        status: true,
                        workDays: { select: { workDate: true }, orderBy: { workDate: 'asc' } },
                    },
                },
            },
        });
        return {
            managers: links.map((l) => ({
                publicId: l.publicId,
                name: l.name,
                job: {
                    publicId: l.job.publicId,
                    title: l.job.title,
                    status: l.job.status,
                    dates: l.job.workDays.map((w) => w.workDate.toISOString().slice(0, 10)),
                },
            })),
        };
    }
    async revoke(accountId, managerPublicId) {
        const row = await this.prisma.jobManager.findUnique({
            where: { publicId: managerPublicId },
            include: { job: { select: { employerProfileId: true } } },
        });
        if (!row)
            throw new ApiError('NOT_FOUND', 'Manager not found');
        const profile = await this.prisma.employerProfile.findUnique({ where: { accountId } });
        if (!profile || profile.id !== row.job.employerProfileId)
            throw new ApiError('NOT_FOUND', 'Manager not found');
        if (row.revokedAt)
            return { revoked: true };
        await this.prisma.jobManager.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
        return { revoked: true };
    }
};
ManagerService = ManagerService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ManagerService);
export { ManagerService };
//# sourceMappingURL=manager.service.js.map