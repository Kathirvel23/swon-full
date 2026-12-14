import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { verifyEmployerByPhone } from './support/verify-employer.js';

/**
 * DEMO SEED — a full, real hiring story left behind in the local database so the
 * app (and screenshots) can be reviewed afterwards:
 *
 *   1 hiring partner (KYC + MSME verified) posts 1 job for 5 workers today,
 *   5 verified workers apply, all 5 are hired (job → FILLED), the shift runs
 *   (4 check in/out with proof photos, 1 no-show), the day is approved, the job
 *   is completed, earnings are priced → approved → marked paid, and both sides
 *   leave a rating.
 *
 * Nothing is mocked: every step goes through the HTTP API. Only KYC/MSME
 * decisions are fixture-written (they normally need an admin), exactly like the
 * other e2e suites.
 *
 * Output: audit-output/demo-<date>/seed.json (ids, phones, money) — used by the
 * report and the screenshot pass. Re-running wipes and re-creates only these
 * demo phones.
 */

const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

function istNowMinutes(): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
  const [h, m] = parts.split(':').map(Number);
  return h * 60 + m;
}

function hhmm(mins: number): string {
  const m = Math.max(0, Math.min(23 * 60 + 59, mins));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

const nowMin = istNowMinutes();
// Check-in window is [start-60, start+120]; open it around "now" so the seeded
// shift can genuinely be checked into while this runs.
const START = hhmm(Math.min(nowMin + 20, 20 * 60));
const END = hhmm(Math.min(nowMin + 20 + 180, 22 * 60 + 30));

const EMP = '+919000019001';
const WORKERS = ['+919000019002', '+919000019003', '+919000019004', '+919000019005', '+919000019006'];
const WORKER_NAMES = ['Ravi Kumar', 'Senthil Murugan', 'Priya Devi', 'Mani Raj', 'Karthik S'];
const PHONES = [EMP, ...WORKERS];

/** 1x1 JPEG — enough for the proof-photo gate (mime + presence are what it checks). */
const PROOF_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwcJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPDs0NDT/wAALCAABAAEBAREA/8QAFAABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AmwA//9k=',
  'base64',
);

let app: INestApplication;
let prisma: PrismaService;
const http = () => request(app.getHttpServer());

let areaId = '';
let city = '';
let skillId = '';
let categoryId = '';
let welfareCode = '';

/** The suite shares one IP rate-limit bucket (150/min), so back off on 429. */
async function retry429<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status !== 429 || attempt >= 8) throw err;
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
}

async function register(phone: string) {
  const req = await retry429(() => http().post('/api/v1/auth/otp/request').send({ phone }).expect(201));
  const verify = await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
  return {
    token: verify.body.data.accessToken as string,
    refreshToken: verify.body.data.refreshToken as string,
    accountPublicId: verify.body.data.account.publicId as string,
  };
}

/**
 * Re-issues the access token after onboarding so the JWT carries the new role.
 * Uses /auth/refresh (30/min) rather than a second OTP (10/min per IP), which
 * otherwise trips the limiter part-way through the seed.
 */
async function refreshSession(refreshToken: string) {
  const res = await http()
    .post('/api/v1/auth/refresh')
    .send({ refreshToken })
    .expect(201);
  return {
    token: res.body.data.accessToken as string,
    refreshToken: res.body.data.refreshToken as string,
  };
}

/** KYC VERIFIED is fixture-written: the real path needs an admin decision. */
async function markKycVerified(phone: string) {
  const account = await prisma.account.findFirst({
    where: { phone: { endsWith: phone.slice(-10) } },
    orderBy: { id: 'desc' },
  });
  if (!account) throw new Error(`no account for ${phone}`);
  await prisma.kycSubmission.create({
    data: {
      accountId: account.id,
      status: 'VERIFIED',
      idType: 'PAN',
      idNumberEnc: Buffer.from('DEMO-SEED'),
      idNumberHash: `demo-${account.id}-${Date.now()}`,
      submittedAt: new Date(),
      decidedAt: new Date(),
    },
  });
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  const phones = PHONES.map((p) => `'${p}'`).join(',');
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
    for (const tbl of ['rating', 'complaint', 'earning', 'payment_order', 'attendance_record', 'crew_member', 'application']) {
      await tx.$executeRawUnsafe(
        `DELETE x FROM ${tbl} x JOIN job jj ON jj.id = x.job_id JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
      ).catch(() => undefined);
    }
    // ratings keyed by account, not job — clear both directions directly
    await tx.$executeRawUnsafe(
      `DELETE r FROM rating r JOIN account a ON a.id IN (r.rater_account_id, r.ratee_account_id) WHERE a.phone IN (${phones})`,
    ).catch(() => undefined);
    for (const tbl of ['job_work_day', 'job_skill', 'job_welfare', 'job_staff_assignment']) {
      await tx.$executeRawUnsafe(
        `DELETE x FROM ${tbl} x JOIN job jj ON jj.id = x.job_id JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
      ).catch(() => undefined);
    }
    await tx.$executeRawUnsafe(
      `DELETE jj FROM job jj JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE ev FROM employer_verification ev JOIN employer_profile ep ON ep.id = ev.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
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
    await tx.$executeRawUnsafe(
      `DELETE n FROM notification n JOIN account a ON a.id = n.recipient_account_id WHERE a.phone IN (${phones})`,
    ).catch(() => undefined);
    await tx.$executeRawUnsafe(
      `DELETE s FROM session s JOIN account a ON a.id = s.account_id WHERE a.phone IN (${phones})`,
    ).catch(() => undefined);
    await tx.$executeRawUnsafe(`DELETE FROM account WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe(`DELETE FROM otp_challenge WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  });

  const catalog = await http().get('/api/v1/catalog').expect(200);
  const coimbatore = catalog.body.data.areas.find((a: { city: string }) => a.city === 'Coimbatore');
  areaId = coimbatore?.publicId ?? catalog.body.data.areas[0].publicId;
  city = coimbatore?.city ?? catalog.body.data.areas[0].city;
  skillId = catalog.body.data.skills[0].publicId;
  categoryId = catalog.body.data.categories[0].publicId;
  const welfare = await http().get('/api/v1/welfare/catalog').expect(200);
  welfareCode = welfare.body.data[0].code;
});

afterAll(async () => {
  await app.close();
});

describe('demo seed — one real job, end to end', () => {
  const state: Record<string, unknown> = {
    date: TODAY,
    shift: { start: START, end: END },
    phones: { employer: EMP, workers: WORKERS },
  };
  let employerToken = '';
  let employerAccountId = '';
  let jobId = '';
  const workerTokens: string[] = [];
  const workerAccountIds: string[] = [];
  const applicationIds: string[] = [];
  const records: { worker: string; recordId: string; status: string }[] = [];

  it('creates a verified hiring partner', async () => {
    let session = await register(EMP);
    await http()
      .post('/api/v1/me/onboarding')
      .set('Authorization', `Bearer ${session.token}`)
      .send({
        role: 'employer',
        orgName: 'Sri Balaji Logistics',
        orgType: 'FIRM',
        contactName: 'Mohan Raj',
        city,
        areaId,
        addressLine: '12, Goods Shed Road',
      })
      .expect(201);
    const freshEmp = await refreshSession(session.refreshToken); // role now employer
    employerToken = freshEmp.token;
    employerAccountId = session.accountPublicId;
    await markKycVerified(EMP);
    await verifyEmployerByPhone(prisma, EMP); // MSME too — publish gate needs both
    state.employer = { org: 'Sri Balaji Logistics', contact: 'Mohan Raj', accountId: employerAccountId };
  });

  it('creates 5 workers with verified KYC', async () => {
    for (let i = 0; i < WORKERS.length; i += 1) {
      let session = await register(WORKERS[i]);
      await http()
        .post('/api/v1/me/onboarding')
        .set('Authorization', `Bearer ${session.token}`)
        .send({
          role: 'worker',
          fullName: WORKER_NAMES[i],
          city,
          areaId,
          bio: 'Loading and packing experience',
          experienceYears: 2 + i,
        })
        .expect(201);
      await http()
        .put('/api/v1/me/skills')
        .set('Authorization', `Bearer ${session.token}`)
        .send({ skills: [{ skillId }] })
        .expect(200);
      await markKycVerified(WORKERS[i]);
      const freshWrk = await refreshSession(session.refreshToken);
      workerTokens.push(freshWrk.token);
      workerAccountIds.push(session.accountPublicId);
    }
    state.workers = WORKER_NAMES.map((n, i) => ({ name: n, phone: WORKERS[i], accountId: workerAccountIds[i] }));
    expect(workerTokens).toHaveLength(5);
  });

  it('posts and publishes the job for 5 workers today', async () => {
    const created = await http()
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({
        title: 'Loading and packing crew — 5 workers for today',
        description:
          'Load finished goods into trucks and pack cartons at our godown. Safety shoes provided. Report to the gate with your ID.',
        categoryId,
        city,
        areaId,
        addressLine: '12, Goods Shed Road · Near bus stand',
        lat: 11.016844,
        lng: 76.955832,
        startsOn: TODAY,
        endsOn: TODAY,
        dayStartTime: START,
        dayEndTime: END,
        payType: 'DAY',
        payAmountPaise: 85_000,
        headcountRequired: 5,
        skillIds: [skillId],
        welfare: [{ code: welfareCode }],
      })
      .expect(201);
    jobId = created.body.data.publicId;
    const published = await http()
      .post(`/api/v1/jobs/${jobId}/publish`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    expect(published.body.data.status).toBe('OPEN');
    state.job = { publicId: jobId, payPerDayPaise: 85_000, headcount: 5, status: 'OPEN' };
  });

  it('has all 5 workers apply', async () => {
    for (let i = 0; i < workerTokens.length; i += 1) {
      const res = await http()
        .post('/api/v1/applications')
        .set('Authorization', `Bearer ${workerTokens[i]}`)
        .set('Idempotency-Key', `demo-apply-${jobId}-${i}`)
        .send({ jobId, coverNote: 'I have loading experience and can start today' })
        .expect(201);
      expect(res.body.data.status).toBe('APPLIED');
      applicationIds.push(res.body.data.publicId);
    }
    const feed = await http()
      .get(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    expect(feed.body.data.applicationCount).toBe(5);
    (state.job as Record<string, unknown>).applicationCount = 5;
  });

  it('shortlists and hires all 5 (job becomes FILLED)', async () => {
    for (let i = 0; i < applicationIds.length; i += 1) {
      await http()
        .post(`/api/v1/applications/${applicationIds[i]}/decision`)
        .set('Authorization', `Bearer ${employerToken}`)
        .set('Idempotency-Key', `demo-shortlist-${jobId}-${i}`)
        .send({ action: 'shortlist', note: 'Verified and nearby' })
        .expect(200);
      await http()
        .post(`/api/v1/applications/${applicationIds[i]}/decision`)
        .set('Authorization', `Bearer ${employerToken}`)
        .set('Idempotency-Key', `demo-hire-${jobId}-${i}`)
        .send({ action: 'hire' })
        .expect(200);
    }
    const job = await http()
      .get(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    expect(job.body.data.status).toBe('FILLED');
    expect(job.body.data.hiredCount).toBe(5);
    (state.job as Record<string, unknown>).status = job.body.data.status;
    (state.job as Record<string, unknown>).hiredCount = job.body.data.hiredCount;
  });

  it('runs the shift: 4 check in, 1 no-show', async () => {
    const token = await http()
      .post(`/api/v1/jobs/${jobId}/attendance/token`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ date: TODAY })
      .expect(201);
    const payload = token.body.data.payload ?? token.body.data.token;
    expect(typeof payload).toBe('string');

    for (let i = 0; i < 4; i += 1) {
      const res = await http()
        .post('/api/v1/attendance/check')
        .set('Authorization', `Bearer ${workerTokens[i]}`)
        .send({ payload, action: 'IN', lat: 11.0169, lng: 76.9558 })
        .expect(201);
      records.push({ worker: WORKER_NAMES[i], recordId: res.body.data.publicId, status: res.body.data.status });
    }
    // 5th worker never arrives — the employer marks it early with a reason
    const roster = await http()
      .get(`/api/v1/jobs/${jobId}/roster`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    const missing = roster.body.data.rows.find(
      (r: { worker: { fullName: string } }) => r.worker.fullName === WORKER_NAMES[4],
    );
    expect(missing?.attendance?.publicId).toBeTruthy();
    const noShow = await http()
      .post(`/api/v1/attendance/${missing.attendance.publicId}/correct`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ status: 'NO_SHOW', reason: 'Did not report to the gate, calls unanswered' })
      .expect(201);
    expect(noShow.body.data.status).toBe('NO_SHOW');
    records.push({ worker: WORKER_NAMES[4], recordId: missing.attendance.publicId, status: 'NO_SHOW' });
    state.attendance = records;
  });

  it('checks the 4 out, uploads proof photos and gets the day approved', async () => {
    // The QR payload is signed and lives 60 s — mint a fresh one for check-out.
    const fresh = await http()
      .post(`/api/v1/jobs/${jobId}/attendance/token`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ date: TODAY })
      .expect(201);
    const outPayload = fresh.body.data.payload ?? fresh.body.data.token;
    for (let i = 0; i < 4; i += 1) {
      const out = await http()
        .post('/api/v1/attendance/check')
        .set('Authorization', `Bearer ${workerTokens[i]}`)
        .send({ payload: outPayload, action: 'OUT' })
        .expect(201);
      const recordId = records[i].recordId;
      await http()
        .post(`/api/v1/attendance/${recordId}/proof`)
        .set('Authorization', `Bearer ${workerTokens[i]}`)
        .attach('file', PROOF_JPEG, { filename: 'proof.jpg', contentType: 'image/jpeg' })
        .query({ lat: '11.0169', lng: '76.9558' })
        .expect(201);
      expect(out.body.data.status).toBe('CHECKED_OUT');
    }
    const approve = await http()
      .post('/api/v1/attendance/approve')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ recordIds: records.slice(0, 4).map((r) => r.recordId) })
      .expect(201);
    expect(approve.body.data.approved).toBe(4);
    state.approved = 4;
  });

  it('completes the job, approves earnings and marks them paid', async () => {
    const done = await http()
      .post(`/api/v1/jobs/${jobId}/complete`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    expect(done.body.data.status).toBe('COMPLETED');

    const earnings = await http()
      .get(`/api/v1/jobs/${jobId}/earnings`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    const rows = earnings.body.data.rows ?? earnings.body.data;
    const eligible = rows.filter((r: { status: string }) => r.status === 'ELIGIBLE');
    expect(eligible.length).toBe(4);

    await http()
      .post('/api/v1/earnings/approve')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ earningIds: eligible.map((r: { publicId: string }) => r.publicId) })
      .expect(201);

    // amountPaise is the net payable (gross − commission); grossPaise/commissionPaise explain it.
    const totalPaise = eligible.reduce((sum: number, r: { amountPaise: number }) => sum + r.amountPaise, 0);
    const paid = await http()
      .post('/api/v1/earnings/mark-paid')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({
        earningIds: eligible.map((r: { publicId: string }) => r.publicId),
        reference: 'NEFT-DEMO-20261213-01',
        totalPaise,
        currency: 'INR',
      });
    if (paid.status !== 201) {
      // eslint-disable-next-line no-console
      console.log('MARK-PAID FAILED', paid.status, JSON.stringify(paid.body), 'totalPaise=', totalPaise);
    }
    expect(paid.status).toBe(201);
    expect(paid.body.data).toBeTruthy();

    state.money = {
      eligibleWorkers: eligible.length,
      cancelledNoShow: rows.length - eligible.length,
      netPayablePaise: totalPaise,
      grossTotalPaise: eligible.reduce((s: number, r: { grossPaise: number }) => s + r.grossPaise, 0),
      commissionPaise: eligible.reduce((s: number, r: { commissionPaise: number }) => s + r.commissionPaise, 0),
      reference: 'NEFT-DEMO-20261213-01',
    };
  });

  it('leaves ratings on both sides', async () => {
    for (let i = 0; i < 4; i += 1) {
      await http()
        .post('/api/v1/ratings')
        .set('Authorization', `Bearer ${employerToken}`)
        .send({
          jobPublicId: jobId,
          rateeAccountPublicId: workerAccountIds[i],
          score: 5,
          tags: [],
          comment: 'On time, worked well with the crew',
        })
        .expect(201);
    }
    await http()
      .post('/api/v1/ratings')
      .set('Authorization', `Bearer ${workerTokens[0]}`)
      .send({
        jobPublicId: jobId,
        rateeAccountPublicId: employerAccountId,
        score: 5,
        tags: [],
        comment: 'Clear instructions, paid on the same day',
      })
      .expect(201);
    state.ratings = { byEmployer: 4, byWorker: 1 };
  });

  it('writes the seed summary for the report and screenshots', async () => {
    const job = await http()
      .get(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    (state.job as Record<string, unknown>).finalStatus = job.body.data.status;
    (state.job as Record<string, unknown>).addressLine = job.body.data.addressLine;
    (state.job as Record<string, unknown>).lat = job.body.data.lat;
    (state.job as Record<string, unknown>).lng = job.body.data.lng;

    const out = resolve(process.cwd(), '..', 'audit-output', `demo-${TODAY}`, 'seed.json');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, JSON.stringify(state, null, 2), 'utf8');
    // eslint-disable-next-line no-console
    console.log(`\nSEED SUMMARY -> ${out}\n${JSON.stringify(state, null, 2)}\n`);
  });
});
