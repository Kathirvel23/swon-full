import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { verifyEmployerByPhone } from './support/verify-employer.js';

/**
 * Post-job location pin — the exact coords the map picker produces must be
 * stored on the job, echoed to the owner, and withheld from a browsing worker
 * until hire (§18 keeps working). Regression guard for the fix that made the
 * post-job form send `lat`/`lng` at all.
 */

const PHONES = {
  emp: '+919000018001',
  wrk: '+919000018002',
};

const PIN = { lat: 11.016844, lng: 76.955832 }; // RS Puram, Coimbatore

let app: INestApplication;
let prisma: PrismaService;
let areaId = '';
let categoryId = '';
let welfareCode = '';
let empToken = '';
let wrkToken = '';
let publishedJobId = '';

const http = () => request(app.getHttpServer());

async function register(phone: string): Promise<string> {
  const req = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  const verify = await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
  return verify.body.data.accessToken as string;
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  const phones = Object.values(PHONES).map((p) => `'${p}'`).join(',');
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
    for (const tbl of ['job_work_day', 'job_skill', 'job_welfare', 'application', 'crew_member']) {
      await tx.$executeRawUnsafe(
        `DELETE x FROM ${tbl} x JOIN job jj ON jj.id = x.job_id JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
      );
    }
    await tx.$executeRawUnsafe(
      `DELETE jj FROM job jj JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE ep FROM employer_profile ep JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE wp FROM worker_profile wp JOIN account a ON a.id = wp.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE kp FROM kyc_submission kp JOIN account a ON a.id = kp.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(`DELETE FROM account WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe(`DELETE FROM otp_challenge WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  });

  const catalog = await http().get('/api/v1/catalog').expect(200);
  areaId = catalog.body.data.areas[0].publicId;
  categoryId = catalog.body.data.categories[0].publicId;
  const welfare = await http().get('/api/v1/welfare/catalog').expect(200);
  welfareCode = welfare.body.data[0].code as string;
});

afterAll(async () => {
  await app.close();
});

describe('post-job location pin', () => {
  it('onboards an employer and a worker', async () => {
    empToken = await register(PHONES.emp);
    await http()
      .post('/api/v1/me/onboarding')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        role: 'employer',
        orgName: 'Pin Test Traders',
        orgType: 'FIRM',
        contactName: 'Pin Manager',
        city: 'Coimbatore',
        areaId,
        addressLine: '5, Test Estate Road',
      })
      .expect(201);
    empToken = await register(PHONES.emp); // role now employer — fresh claims

    wrkToken = await register(PHONES.wrk);
    await http()
      .post('/api/v1/me/onboarding')
      .set('Authorization', `Bearer ${wrkToken}`)
      .send({ role: 'worker', fullName: 'Pin Worker', city: 'Coimbatore', areaId, bio: 'Packing' })
      .expect(201);
    wrkToken = await register(PHONES.wrk);
  });

  it('stores the dropped pin and never leaks it to a browsing worker', async () => {
    const created = await http()
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        title: 'Pin drop packing shift',
        description: 'Packing and stacking at our RS Puram godown. The pin is the gate on the lane.',
        categoryId,
        city: 'Coimbatore',
        areaId,
        addressLine: '5, Test Estate Road',
        lat: PIN.lat,
        lng: PIN.lng,
        startsOn: '2026-12-20',
        endsOn: '2026-12-21',
        dayStartTime: '09:00',
        dayEndTime: '18:00',
        payType: 'DAY',
        payAmountPaise: 75_000,
        headcountRequired: 2,
        welfare: [{ code: welfareCode }],
      })
      .expect(201);
    const jobId = created.body.data.publicId as string;
    publishedJobId = jobId;

    // Publish so a browsing worker can open the job at all (drafts are 404 for
    // non-owners) — the privacy rule is about a live listing, not a draft.
    await verifyEmployerByPhone(prisma, PHONES.emp);
    await http()
      .post(`/api/v1/jobs/${jobId}/publish`)
      .set('Authorization', `Bearer ${empToken}`)
      .expect(201);

    const owner = await http()
      .get(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${empToken}`)
      .expect(200);
    expect(owner.body.data.coordinatesAvailable).toBe(true);
    expect(owner.body.data.lat).toBeCloseTo(PIN.lat, 6);
    expect(owner.body.data.lng).toBeCloseTo(PIN.lng, 6);

    const asWorker = await http()
      .get(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${wrkToken}`)
      .expect(200);
    expect(asWorker.body.data.coordinatesAvailable).toBe(false);
    expect(asWorker.body.data.lat).toBeUndefined();
    expect(asWorker.body.data.addressLine).toBe('');

    const row = await prisma.job.findUnique({
      where: { publicId: jobId },
      select: { lat: true, lng: true },
    });
    expect(Number(row?.lat)).toBeCloseTo(PIN.lat, 6);
    expect(Number(row?.lng)).toBeCloseTo(PIN.lng, 6);
  });

  it('hands the pin to the worker once hired (so Maps opens on the gate)', async () => {
    const account = await prisma.account.findUnique({ where: { phone: PHONES.wrk } });
    await prisma.kycSubmission.create({
      data: {
        accountId: account!.id,
        status: 'VERIFIED',
        idType: 'PAN',
        idNumberEnc: Buffer.from('PIN-E2E'),
        idNumberHash: `pin-e2e-${account!.id}`,
        submittedAt: new Date(),
        decidedAt: new Date(),
      },
    });

    const applied = await http()
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${wrkToken}`)
      // Key is scoped to the run: a reused key with a different body is a 409.
      .set('Idempotency-Key', `pin-e2e-apply-${publishedJobId}`)
      .send({ jobId: publishedJobId, coverNote: 'Packing experience' })
      .expect(201);
    const applicationId = applied.body.data.publicId as string;

    await http()
      .post(`/api/v1/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${empToken}`)
      .set('Idempotency-Key', `pin-e2e-hire-${publishedJobId}`)
      .send({ action: 'hire' })
      .expect(200);

    const hiredView = await http()
      .get(`/api/v1/jobs/${publishedJobId}`)
      .set('Authorization', `Bearer ${wrkToken}`)
      .expect(200);
    expect(hiredView.body.data.coordinatesAvailable).toBe(true);
    expect(hiredView.body.data.lat).toBeCloseTo(PIN.lat, 6);
    expect(hiredView.body.data.lng).toBeCloseTo(PIN.lng, 6);
    expect(hiredView.body.data.addressLine).toBe('5, Test Estate Road');
  });

  it('still accepts a job with no pin (area-only fallback stays valid)', async () => {
    const created = await http()
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        title: 'Area only packing shift',
        description: 'Packing and stacking at our godown. No pin captured, area centroid is used.',
        categoryId,
        city: 'Coimbatore',
        areaId,
        addressLine: '5, Test Estate Road',
        startsOn: '2026-12-22',
        endsOn: '2026-12-22',
        dayStartTime: '09:00',
        dayEndTime: '18:00',
        payType: 'DAY',
        payAmountPaise: 70_000,
        headcountRequired: 1,
      })
      .expect(201);
    const owner = await http()
      .get(`/api/v1/jobs/${created.body.data.publicId}`)
      .set('Authorization', `Bearer ${empToken}`)
      .expect(200);
    expect(owner.body.data.coordinatesAvailable).toBe(false);
    expect(owner.body.data.lat).toBeUndefined();
  });
});
