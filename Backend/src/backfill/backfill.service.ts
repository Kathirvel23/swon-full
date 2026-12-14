import { Injectable, Logger } from '@nestjs/common';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';

/**
 * Auto-backfill: a worker who never shows up leaves a hole in the crew.
 *
 * When the no-show sweep marks someone NO_SHOW, this fires a short, capped
 * blast of offers to available workers near the venue — first accept wins, the
 * rest expire. Everything is idempotent per (job, worker): a re-run of the
 * sweep, a crash mid-way or two sweeps overlapping never double-offer.
 *
 * Defaults (env-overridable): 10 offers, 10 km if the venue has coordinates,
 * 10 minutes to accept.
 */
const OFFER_COUNT = () => Number(process.env.BACKFILL_OFFER_COUNT ?? 10);
const RADIUS_KM = () => Number(process.env.BACKFILL_RADIUS_KM ?? 10);
const RESPOND_MIN = () => Number(process.env.BACKFILL_RESPOND_MIN ?? 10);
const ENABLED = () => (process.env.BACKFILL_ENABLED ?? 'true') !== 'false';

type Candidate = { id: bigint; accountId: bigint; city: string | null; areaId: bigint | null };

@Injectable()
export class BackfillService {
  private readonly log = new Logger(BackfillService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dispatcher: DispatcherService,
  ) {}

  /**
   * Called right after a no-show is recorded. Never throws: a backfill problem
   * must not break the sweep that is closing out the day for everyone else.
   */
  async onNoShow(jobId: bigint, workDayId: bigint, workerProfileId: bigint): Promise<number> {
    if (!ENABLED()) return 0;
    try {
      return await this.offer(jobId, workDayId, workerProfileId);
    } catch (e) {
      this.log.warn(`backfill failed for job ${jobId}: ${String(e)}`);
      return 0;
    }
  }

  private async offer(jobId: bigint, workDayId: bigint, workerProfileId: bigint): Promise<number> {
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
    if (!job) throw new ApiError('NOT_FOUND', 'Job not found');
    // Only a job that still needs people is worth re-filling.
    if (!['OPEN', 'HIRING', 'FILLED', 'IN_PROGRESS'].includes(job.status)) return 0;

    const workDay = await this.prisma.jobWorkDay.findUnique({ where: { id: workDayId } });
    if (!workDay) return 0;

    // A live blast for this job is already in flight — do not spam the pool.
    // (A new wave only goes out once the previous offers have expired.)
    const live = await this.prisma.quickMatchOffer.count({
      where: { jobId, status: 'PENDING', respondBy: { gt: new Date() } },
    });
    if (live > 0) return 0;

    // Already-offered or already-linked workers are excluded up front.
    const [offers, applications, crew] = await Promise.all([
      this.prisma.quickMatchOffer.findMany({ where: { jobId }, select: { workerProfileId: true } }),
      this.prisma.application.findMany({ where: { jobId }, select: { workerProfileId: true } }),
      this.prisma.crewMember.findMany({ where: { jobId }, select: { workerProfileId: true } }),
    ]);
    const taken = new Set<string>([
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

    const scored: { c: Candidate; score: number }[] = [];
    for (const c of pool) {
      if (taken.has(c.id.toString())) continue;
      // Same-area workers rank first; distance is only a filter when we know it.
      let score = c.areaId === job.areaId ? 2 : 1;
      if (jobLat != null && jobLng != null) {
        const distance = await this.distanceKm(c, jobLat, jobLng);
        if (distance != null) {
          // Known location: honour the radius.
          if (distance > radius) continue;
          score += Math.max(0, (radius - distance) / radius);
        }
        // Unknown location (area has no coordinates): still eligible, ranked
        // last — the worker sees the venue address before accepting.
      }
      scored.push({ c, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const chosen = scored.slice(0, OFFER_COUNT()).map((s) => s.c);

    if (chosen.length === 0) return 0;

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
    } catch (e) {
      // Offers are the source of truth; a missing template must not undo them.
      this.log.warn(`backfill notify failed for job ${job.publicId}: ${String(e)}`);
    }
    return chosen.length;
  }

  /** Straight-line distance when the worker's area has coordinates. */
  private async distanceKm(c: Candidate, jobLat: number, jobLng: number): Promise<number | null> {
    if (c.areaId == null) return null;
    const area = await this.prisma.area.findUnique({
      where: { id: c.areaId },
      select: { lat: true, lng: true },
    });
    if (!area?.lat || !area?.lng) return null;
    const lat = Number(area.lat);
    const lng = Number(area.lng);
    const R = 6371;
    const dLat = ((jobLat - lat) * Math.PI) / 180;
    const dLng = ((jobLng - lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat * Math.PI) / 180) * Math.cos((jobLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
}
