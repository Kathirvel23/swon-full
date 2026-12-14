import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Venue manager ("supervisor") access.
 *
 * The promise being tested: an employer invites one phone number to one job;
 * that person logs in with the normal OTP, and can then open the roster, look
 * at the proof photo and approve the day — for THAT job only. Approving is what
 * releases pay, so every "someone else's job" case must be a flat 404.
 *
 * Fixtures are written straight into the test database (jobs/crew/attendance)
 * because publishing a job through the API needs a verified organisation, and
 * this suite is about access scoping, not the verification journey.
 */

const rnd = String(Date.now()).slice(-6);
const PHONES = {
  employer: `+9198${rnd}41`,
  manager: `+9198${rnd}42`,
  outsider: `+9198${rnd}43`,
  worker: `+9198${rnd}44`,
};

let app: INestApplication;
let prisma: PrismaService;
let employerToken = '';
let managerToken = '';
let outsiderToken = '';
let managerPhoneTail = '';

let jobPublicId = '';
let otherJobPublicId = '';
let recordPublicId = '';
let otherRecordPublicId = '';
let invitePublicId = '';

const http = () => request(app.getHttpServer());
const uploadDir = join(process.cwd(), 'uploads-e2e-manager');

async function login(phone: string): Promise<string> {
  const req = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  const verify = await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
  return verify.body.data.accessToken as string;
}

async function accountIdOf(phone: string): Promise<bigint> {
  const row = await prisma.account.findFirstOrThrow({ where: { phone: { endsWith: phone.slice(-10) } } });
  return row.id;
}

/** One employer-owned job with one worker already checked out (proof attached). */
async function buildShift(
  employerProfileId: bigint,
  workerProfileId: bigint,
  categoryId: bigint,
  areaId: bigint,
  suffix: string,
) {
  const job = await prisma.job.create({
    data: {
      employerProfileId,
      title: `Venue shift ${suffix}`,
      description: 'Manager scoping fixture',
      categoryId,
      city: 'Coimbatore',
      areaId,
      addressLine: 'Test venue road',
      startsOn: new Date('2026-12-01'),
      endsOn: new Date('2026-12-02'),
      dayStartTime: new Date(Date.UTC(1970, 0, 1, 9, 0, 0)),
      dayEndTime: new Date(Date.UTC(1970, 0, 1, 18, 0, 0)),
      payType: 'DAY',
      payAmountPaise: 50_000n,
      headcountRequired: 1,
      status: 'OPEN',
      publishedAt: new Date(),
    },
  });
  const workDay = await prisma.jobWorkDay.create({
    data: {
      jobId: job.id,
      workDate: new Date('2026-12-01'),
      startTime: new Date(Date.UTC(1970, 0, 1, 9, 0, 0)),
      endTime: new Date(Date.UTC(1970, 0, 1, 18, 0, 0)),
    },
  });
  const application = await prisma.application.create({
    data: { jobId: job.id, workerProfileId, status: 'HIRED', decidedAt: new Date() },
  });
  const crew = await prisma.crewMember.create({
    data: { jobId: job.id, applicationId: application.id, workerProfileId, status: 'ACTIVE' },
  });
  const proofKey = `proof-e2e-${rnd}-${suffix}.jpg`;
  const record = await prisma.attendanceRecord.create({
    data: {
      jobId: job.id,
      workDayId: workDay.id,
      workerProfileId,
      crewMemberId: crew.id,
      status: 'CHECKED_OUT',
      checkInAt: new Date(),
      checkOutAt: new Date(),
      durationMinutes: 480,
      proofStorageKey: proofKey,
      proofCapturedAt: new Date(),
    },
  });
  return { job, record };
}

beforeAll(async () => {
  // The proof route reads the file from disk, so the fixture needs real bytes.
  process.env.UPLOAD_DIR = uploadDir;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, `proof-e2e-${rnd}-a.jpg`), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  employerToken = await login(PHONES.employer);
  outsiderToken = await login(PHONES.outsider);
  await login(PHONES.worker);

  const employerAccount = await accountIdOf(PHONES.employer);
  const workerAccount = await accountIdOf(PHONES.worker);
  const outsiderAccount = await accountIdOf(PHONES.outsider);
  await prisma.account.update({ where: { id: employerAccount }, data: { role: 'employer', status: 'ACTIVE' } });
  await prisma.account.update({ where: { id: workerAccount }, data: { role: 'worker', status: 'ACTIVE' } });
  await prisma.account.update({ where: { id: outsiderAccount }, data: { role: 'employer', status: 'ACTIVE' } });
  // Role lives in the JWT, so mint again after the direct write.
  employerToken = await login(PHONES.employer);
  outsiderToken = await login(PHONES.outsider);

  const area = await prisma.area.create({ data: { city: 'Coimbatore', name: `E2E area ${rnd}` } });
  const category = await prisma.jobCategory.create({ data: { code: `E2E-${rnd}`, name: 'Catering' } });

  const employerProfile = await prisma.employerProfile.create({
    data: {
      accountId: employerAccount,
      orgName: `E2E venues ${rnd}`,
      contactName: 'Owner',
      city: 'Coimbatore',
      areaId: area.id,
      addressLine: 'Test venue road',
      verificationStatus: 'VERIFIED',
    },
  });
  const outsiderProfile = await prisma.employerProfile.create({
    data: {
      accountId: outsiderAccount,
      orgName: `Other venues ${rnd}`,
      contactName: 'Other owner',
      city: 'Coimbatore',
      areaId: area.id,
      addressLine: 'Elsewhere road',
      verificationStatus: 'VERIFIED',
    },
  });
  expect(outsiderProfile.id).toBeGreaterThan(0n);

  const workerProfile = await prisma.workerProfile.create({
    data: { accountId: workerAccount, fullName: `E2E worker ${rnd}` },
  });

  const first = await buildShift(employerProfile.id, workerProfile.id, category.id, area.id, 'a');
  const second = await buildShift(employerProfile.id, workerProfile.id, category.id, area.id, 'b');
  jobPublicId = first.job.publicId;
  recordPublicId = first.record.publicId;
  otherJobPublicId = second.job.publicId;
  otherRecordPublicId = second.record.publicId;

  managerPhoneTail = PHONES.manager;
});

afterAll(async () => {
  await app?.close();
});

describe('venue manager invites', () => {
  it('the job owner can invite a supervisor by phone', async () => {
    const res = await http()
      .post('/api/v1/manager/invites')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ jobPublicId, phone: PHONES.manager, name: 'Venue supervisor' })
      .expect(201);

    expect(res.body.data.manager.jobPublicId).toBe(jobPublicId);
    expect(res.body.data.manager.linked).toBe(false);
    invitePublicId = res.body.data.manager.publicId;
  });

  it('rejects a phone that is not 10 digits', async () => {
    await http()
      .post('/api/v1/manager/invites')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ jobPublicId, phone: '12345', name: 'Nobody' })
      .expect(422);
  });

  it('refuses to invite onto a job the caller does not own', async () => {
    await http()
      .post('/api/v1/manager/invites')
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ jobPublicId, phone: PHONES.manager, name: 'Sneaky' })
      .expect(404);
  });
});

describe('the invited supervisor', () => {
  it('gets the employer role at first login and sees exactly that job', async () => {
    managerToken = await login(PHONES.manager);

    // No invite → no role; the invite is the only way in.
    const account = await prisma.account.findFirstOrThrow({
      where: { phone: { endsWith: PHONES.manager.slice(-10) } },
      select: { role: true, status: true },
    });
    expect(account.role).toBe('employer');
    expect(account.status).toBe('ACTIVE');

    const jobs = await http()
      .get('/api/v1/manager/my-jobs')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    const list = jobs.body.data.managers as { job: { publicId: string } }[];
    expect(list.map((m) => m.job.publicId)).toEqual([jobPublicId]);
  });

  it('can open the roster and read the proof photo', async () => {
    const roster = await http()
      .get(`/api/v1/jobs/${jobPublicId}/roster?date=2026-12-01`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(roster.body.data.rows.length).toBe(1);

    const proof = await http()
      .get(`/api/v1/attendance/${recordPublicId}/proof`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(String(proof.body.data.dataUrl)).toMatch(/^data:image\//);
  });

  it('cannot open a job it was not invited to', async () => {
    await http()
      .get(`/api/v1/jobs/${otherJobPublicId}/roster?date=2026-12-01`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(404);

    await http()
      .get(`/api/v1/attendance/${otherRecordPublicId}/proof`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(404);
  });

  it('cannot approve another venue’s shift (approval is what releases pay)', async () => {
    await http()
      .post('/api/v1/attendance/approve')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ recordIds: [otherRecordPublicId] })
      .expect(404);
  });

  it('can approve its own shift', async () => {
    const res = await http()
      .post('/api/v1/attendance/approve')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ recordIds: [recordPublicId] })
      .expect(201);
    expect(res.body.data.approved).toBe(1);

    const row = await prisma.attendanceRecord.findFirstOrThrow({ where: { publicId: recordPublicId } });
    expect(row.status).toBe('APPROVED');

    const log = await prisma.auditLog.findFirst({
      where: { action: 'ATTENDANCE_APPROVED', entityPublicId: jobPublicId },
      orderBy: { id: 'desc' },
    });
    // The audit trail must not claim the supervisor was the employer.
    expect(log?.actorRole).toBe('MANAGER');
  });

  it('loses access the moment the invite is revoked', async () => {
    await http()
      .delete(`/api/v1/manager/invites/${invitePublicId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);

    await http()
      .get(`/api/v1/jobs/${jobPublicId}/roster?date=2026-12-01`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(404);

    const jobs = await http()
      .get('/api/v1/manager/my-jobs')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(jobs.body.data.managers).toEqual([]);
  });
});
