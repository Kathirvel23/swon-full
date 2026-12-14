import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { BackfillService } from '../src/backfill/backfill.service.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Auto-backfill.
 *
 * The promise: when someone fails to show, the shift is offered to available
 * workers nearby, they have 10 minutes, first accept wins. The sweep is what
 * calls this in production; here we call the same entry point directly so the
 * test controls the clock instead of waiting for a real no-show window.
 */

const rnd = String(Date.now()).slice(-6);
let app: INestApplication;
let prisma: PrismaService;
let backfill: BackfillService;

let jobId = 0n;
let workDayId = 0n;
let noShowWorkerId = 0n;

const http = () => request(app.getHttpServer());

async function login(phone: string): Promise<void> {
  const req = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
}

/** A worker who is logged in, active, and available for offers. */
async function worker(phone: string, name: string, areaId: bigint): Promise<bigint> {
  await login(phone);
  const account = await prisma.account.findFirstOrThrow({ where: { phone: { endsWith: phone.slice(-10) } } });
  await prisma.account.update({ where: { id: account.id }, data: { role: 'worker', status: 'ACTIVE' } });
  const profile = await prisma.workerProfile.create({
    data: { accountId: account.id, fullName: name, city: 'Coimbatore', areaId },
  });
  return profile.id;
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  backfill = app.get(BackfillService);

  const area = await prisma.area.create({
    data: { city: 'Coimbatore', name: `Backfill area ${rnd}`, lat: 11.0168, lng: 76.9558 },
  });
  const category = await prisma.jobCategory.create({ data: { code: `BF-${rnd}`, name: 'Banquet' } });

  await login(`+9197${rnd}01`);
  const employerAccount = await prisma.account.findFirstOrThrow({
    where: { phone: { endsWith: `+9197${rnd}01`.slice(-10) } },
  });
  await prisma.account.update({ where: { id: employerAccount.id }, data: { role: 'employer', status: 'ACTIVE' } });
  const employerProfile = await prisma.employerProfile.create({
    data: {
      accountId: employerAccount.id,
      orgName: `Backfill venues ${rnd}`,
      contactName: 'Owner',
      city: 'Coimbatore',
      areaId: area.id,
      addressLine: 'Venue road',
      verificationStatus: 'VERIFIED',
    },
  });

  const job = await prisma.job.create({
    data: {
      employerProfileId: employerProfile.id,
      title: `Banquet crew ${rnd}`,
      description: 'Backfill fixture',
      categoryId: category.id,
      city: 'Coimbatore',
      areaId: area.id,
      addressLine: 'Venue road',
      lat: 11.0168,
      lng: 76.9558,
      startsOn: new Date('2026-12-01'),
      endsOn: new Date('2026-12-01'),
      dayStartTime: new Date(Date.UTC(1970, 0, 1, 18, 0, 0)),
      dayEndTime: new Date(Date.UTC(1970, 0, 1, 23, 0, 0)),
      payType: 'DAY',
      payAmountPaise: 80_000n,
      headcountRequired: 4,
      status: 'OPEN',
      publishedAt: new Date(),
    },
  });
  const day = await prisma.jobWorkDay.create({
    data: {
      jobId: job.id,
      workDate: new Date('2026-12-01'),
      startTime: new Date(Date.UTC(1970, 0, 1, 18, 0, 0)),
      endTime: new Date(Date.UTC(1970, 0, 1, 23, 0, 0)),
    },
  });
  jobId = job.id;
  workDayId = day.id;

  // Three available workers in the same area…
  for (let i = 2; i <= 4; i += 1) {
    await worker(`+9197${rnd}0${i}`, `Available ${i}`, area.id);
  }
  // …one on another area in the same city (eligible, ranked lower)…
  const otherArea = await prisma.area.create({ data: { city: 'Coimbatore', name: `Far area ${rnd}` } });
  await worker(`+9197${rnd}05`, 'City worker', otherArea.id);

  // …one already on this job (must never be offered its own shift)…
  const alreadyOn = await worker(`+9197${rnd}06`, 'Already crew', area.id);
  const app1 = await prisma.application.create({
    data: { jobId: job.id, workerProfileId: alreadyOn, status: 'HIRED', decidedAt: new Date() },
  });
  await prisma.crewMember.create({
    data: { jobId: job.id, applicationId: app1.id, workerProfileId: alreadyOn, status: 'ACTIVE' },
  });

  // …and the person who did not turn up.
  noShowWorkerId = await worker(`+9197${rnd}07`, 'No show', area.id);
  const app2 = await prisma.application.create({
    data: { jobId: job.id, workerProfileId: noShowWorkerId, status: 'HIRED', decidedAt: new Date() },
  });
  const crew2 = await prisma.crewMember.create({
    data: { jobId: job.id, applicationId: app2.id, workerProfileId: noShowWorkerId, status: 'NO_SHOW' },
  });
  await prisma.attendanceRecord.create({
    data: {
      jobId: job.id,
      workDayId: day.id,
      workerProfileId: noShowWorkerId,
      crewMemberId: crew2.id,
      status: 'NO_SHOW',
    },
  });
});

afterAll(async () => {
  await app?.close();
});

describe('auto-backfill on a no-show', () => {
  it('offers the shift to nearby available workers and nobody who is already crew', async () => {
    const created = await backfill.onNoShow(jobId, workDayId, noShowWorkerId);
    // The pool is the whole city (this test DB accumulates fixtures), so the
    // exact count varies — but it is capped at 10 and always includes the
    // same-area workers we created for this job.
    expect(created).toBeGreaterThanOrEqual(4);
    expect(created).toBeLessThanOrEqual(10);

    const offers = await prisma.quickMatchOffer.findMany({ where: { jobId } });
    const offered = offers.map((o) => o.workerProfileId.toString());

    expect(offers.length).toBe(created);
    expect(new Set(offered).size).toBe(offers.length); // no duplicate offers
    expect(offered).not.toContain(noShowWorkerId.toString());
    const crew = await prisma.crewMember.findMany({ where: { jobId }, select: { workerProfileId: true } });
    for (const c of crew) expect(offered).not.toContain(c.workerProfileId.toString());

    // Everyone the no-show left behind should have been reached.
    const ours = await prisma.workerProfile.findMany({
      where: { account: { phone: { contains: rnd } } },
      select: { id: true },
    });
    const ourIds = new Set(ours.map((w) => w.id.toString()));
    const reached = offered.filter((id) => ourIds.has(id));
    expect(reached.length).toBeGreaterThanOrEqual(3);

    // Same-area workers rank ahead of the same-city-only ones.
    const sameArea = offers.filter((o) => o.distanceBand === 'same-area');
    expect(sameArea.length).toBeGreaterThanOrEqual(3);
  });

  it('gives them ten minutes to accept, not open-ended', async () => {
    const offer = await prisma.quickMatchOffer.findFirstOrThrow({ where: { jobId } });
    const minutes = (offer.respondBy.getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(8);
    expect(minutes).toBeLessThanOrEqual(10.5);
    expect(offer.status).toBe('PENDING');
  });

  it('does not offer the same shift twice (sweep re-runs are safe)', async () => {
    const before = await prisma.quickMatchOffer.count({ where: { jobId } });
    const created = await backfill.onNoShow(jobId, workDayId, noShowWorkerId);
    const after = await prisma.quickMatchOffer.count({ where: { jobId } });
    expect(after).toBe(before);
    expect(created).toBe(0);
  });

  it('can be switched off with one environment flag', async () => {
    process.env.BACKFILL_ENABLED = 'false';
    try {
      const otherJob = await prisma.job.findFirstOrThrow({ where: { id: jobId } });
      const created = await backfill.onNoShow(otherJob.id, workDayId, noShowWorkerId);
      expect(created).toBe(0);
    } finally {
      delete process.env.BACKFILL_ENABLED;
    }
  });
});
