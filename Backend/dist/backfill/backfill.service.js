var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var BackfillService_1;
import { Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';
const OFFER_COUNT = () => Number(process.env.BACKFILL_OFFER_COUNT ?? 10);
const RADIUS_KM = () => Number(process.env.BACKFILL_RADIUS_KM ?? 10);
const RESPOND_MIN = () => Number(process.env.BACKFILL_RESPOND_MIN ?? 10);
const ENABLED = () => (process.env.BACKFILL_ENABLED ?? 'true') !== 'false';
let BackfillService = BackfillService_1 = class BackfillService {
    prisma;
    dispatcher;
    log = new Logger(BackfillService_1.name);
    constructor(prisma, dispatcher) {
        this.prisma = prisma;
        this.dispatcher = dispatcher;
    }
    async onNoShow(jobId, workDayId, workerProfileId) {
        if (!ENABLED())
            return 0;
        try {
            return await this.offer(jobId, workDayId, workerProfileId);
        }
        catch (e) {
            this.log.warn(`backfill failed for job ${jobId}: ${String(e)}`);
            return 0;
        }
    }
    async offer(jobId, workDayId, workerProfileId) {
        const job = await this.prisma.job.findUnique({
            where: { id: jobId },
            select: {
                id: true,
                publicId: true,
                title: true,
                city: true,
                areaId: true,
                lat: true,
                lng: true,
                status: true,
                employerProfileId: true,
            },
        });
        if (!job)
            throw new ApiError('NOT_FOUND', 'Job not found');
        if (!['OPEN', 'HIRING', 'FILLED', 'IN_PROGRESS'].includes(job.status))
            return 0;
        const workDay = await this.prisma.jobWorkDay.findUnique({ where: { id: workDayId } });
        if (!workDay)
            return 0;
        const live = await this.prisma.quickMatchOffer.count({
            where: { jobId, status: 'PENDING', respondBy: { gt: new Date() } },
        });
        if (live > 0)
            return 0;
        const [offers, applications, crew] = await Promise.all([
            this.prisma.quickMatchOffer.findMany({ where: { jobId }, select: { workerProfileId: true } }),
            this.prisma.application.findMany({ where: { jobId }, select: { workerProfileId: true } }),
            this.prisma.crewMember.findMany({ where: { jobId }, select: { workerProfileId: true } }),
        ]);
        const taken = new Set([
            ...offers.map((o) => o.workerProfileId.toString()),
            ...applications.map((a) => a.workerProfileId.toString()),
            ...crew.map((c) => c.workerProfileId.toString()),
            workerProfileId.toString(),
        ]);
        const pool = await this.prisma.workerProfile.findMany({
            where: {
                account: { status: 'ACTIVE', role: 'worker' },
                OR: [{ areaId: job.areaId }, { city: job.city }],
            },
            select: { id: true, accountId: true, city: true, areaId: true },
            take: 200,
        });
        const jobLat = job.lat == null ? null : Number(job.lat);
        const jobLng = job.lng == null ? null : Number(job.lng);
        const radius = RADIUS_KM();
        const scored = [];
        for (const c of pool) {
            if (taken.has(c.id.toString()))
                continue;
            let score = c.areaId === job.areaId ? 2 : 1;
            if (jobLat != null && jobLng != null) {
                const distance = await this.distanceKm(c, jobLat, jobLng);
                if (distance != null) {
                    if (distance > radius)
                        continue;
                    score += Math.max(0, (radius - distance) / radius);
                }
            }
            scored.push({ c, score });
        }
        scored.sort((a, b) => b.score - a.score);
        const chosen = scored.slice(0, OFFER_COUNT()).map((s) => s.c);
        if (chosen.length === 0)
            return 0;
        const respondBy = new Date(Date.now() + RESPOND_MIN() * 60_000);
        await this.prisma.quickMatchOffer.createMany({
            data: chosen.map((c) => ({
                jobId: job.id,
                workerProfileId: c.id,
                status: 'PENDING',
                waveNo: 1,
                requiredHeadcount: 1,
                respondBy,
                windowStart: workDay.startTime,
                windowEnd: workDay.endTime,
                distanceBand: c.areaId === job.areaId ? 'same-area' : 'same-city',
                requirementSnapshot: `${job.title} · backfill`.slice(0, 255),
            })),
            skipDuplicates: true,
        });
        try {
            await this.dispatcher.enqueue({
                eventKey: 'QUICKMATCH_OFFER',
                recipientAccountIds: chosen.map((c) => c.accountId),
                contextType: 'JOB',
                contextPublicId: job.publicId,
                args: { window: `${RESPOND_MIN()} min` },
            });
        }
        catch (e) {
            this.log.warn(`backfill notify failed for job ${job.publicId}: ${String(e)}`);
        }
        return chosen.length;
    }
    async distanceKm(c, jobLat, jobLng) {
        if (c.areaId == null)
            return null;
        const area = await this.prisma.area.findUnique({
            where: { id: c.areaId },
            select: { lat: true, lng: true },
        });
        if (!area?.lat || !area?.lng)
            return null;
        const lat = Number(area.lat);
        const lng = Number(area.lng);
        const R = 6371;
        const dLat = ((jobLat - lat) * Math.PI) / 180;
        const dLng = ((jobLng - lng) * Math.PI) / 180;
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos((lat * Math.PI) / 180) * Math.cos((jobLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(a));
    }
};
BackfillService = BackfillService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        DispatcherService])
], BackfillService);
export { BackfillService };
//# sourceMappingURL=backfill.service.js.map