import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Phase 1 payment lifecycle (mock adapters only — no money, no network).
 * Proves: commission snapshot, collection, allocations, payouts, refunds,
 * idempotency, duplicate/unauthorised access, and manual settlement.
 */

const P = {
  employer: '+919360000001',
  worker: '+919360000002',
  admin: '+919000000009', // ADMIN_PHONES in vitest.config.e2e.ts
};

let app: INestApplication;
let prisma: PrismaService;
let areaId = '';
let categoryId = '';
let welfareCode = '';
let employerToken = '';
let workerToken = '';
let adminToken = '';

const http = () => request(app.getHttpServer());

async function register(phone: string): Promise<string> {
  const req = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  const verify = await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
  return verify.body.data.accessToken as string;
}

async function verifyKyc(phone: string, tag: string) {
  const account = await prisma.account.findUniqueOrThrow({ where: { phone } });
  const existing = await prisma.kycSubmission.findFirst({ where: { accountId: account.id } });
  if (existing) {
    await prisma.kycSubmission.update({ where: { id: existing.id }, data: { status: 'VERIFIED' } });
    return;
  }
  await prisma.kycSubmission.create({
    data: {
      accountId: account.id,
      status: 'VERIFIED',
      idType: 'PAN',
      idNumberEnc: Buffer.from(`PHASE1-${tag}`),
      idNumberHash: `phase1-kyc-${account.id}`,
      submittedAt: new Date(),
      decidedAt: new Date(),
    },
  });
}

/** Create → publish → apply → hire → approve attendance → complete → approve earnings. */
async function makeJob(label: string, day: string): Promise<{ jobPublicId: string; earningIds: string[] }> {
  const create = await http()
    .post('/api/v1/jobs')
    .set('Authorization', `Bearer ${employerToken}`)
    .send({
      title: `Phase1 ${label}`,
      description: 'Phase 1 payment lifecycle fixture with a sufficiently long description.',
      categoryId,
      city: 'Coimbatore',
      areaId,
      addressLine: '12 Test Street',
      startsOn: day,
      endsOn: day,
      dayStartTime: '09:00',
      dayEndTime: '18:00',
      payType: 'DAY',
      payAmountPaise: 100_000, // ₹1,000
      headcountRequired: 1,
      skillIds: [],
      welfare: [{ code: welfareCode }],
    })
    .expect(201);
  const jobPublicId = create.body.data.publicId as string;

  await http()
    .post(`/api/v1/jobs/${jobPublicId}/publish`)
    .set('Authorization', `Bearer ${employerToken}`)
    .expect(201);

  const apply = await http()
    .post('/api/v1/applications')
    .set('Authorization', `Bearer ${workerToken}`)
    .set('Idempotency-Key', `apply-${label}`)
    .send({ jobId: jobPublicId })
    .expect(201);

  await http()
    .post(`/api/v1/applications/${apply.body.data.publicId}/decision`)
    .set('Authorization', `Bearer ${employerToken}`)
    .set('Idempotency-Key', `hire-${label}`)
    .send({ action: 'hire' })
    .expect(200);

  await prisma.attendanceRecord.updateMany({
    where: { job: { publicId: jobPublicId } },
    data: {
      status: 'APPROVED',
      checkInAt: new Date(`${day}T09:00:00.000Z`),
      checkOutAt: new Date(`${day}T18:00:00.000Z`),
      durationMinutes: 540,
      checkSource: 'EMPLOYER',
    },
  });
  // Setup shortcut: the real flow flips OPEN/HIRING/FILLED → IN_PROGRESS on
  // the first check-in; this fixture approves attendance directly.
  await prisma.job.update({ where: { publicId: jobPublicId }, data: { status: 'IN_PROGRESS' } });

  await http()
    .post(`/api/v1/jobs/${jobPublicId}/complete`)
    .set('Authorization', `Bearer ${employerToken}`)
    .expect(201);

  const earnings = await prisma.earning.findMany({
    where: { job: { publicId: jobPublicId } },
    select: { publicId: true },
  });
  await http()
    .post('/api/v1/earnings/approve')
    .set('Authorization', `Bearer ${employerToken}`)
    .set('Idempotency-Key', `approve-${label}`)
    .send({ earningIds: earnings.map((e) => e.publicId) })
    .expect(201);

  return { jobPublicId, earningIds: earnings.map((e) => e.publicId) };
}

function order(jobPublicId: string, key: string, simulation?: unknown) {
  return http()
    .post('/api/v1/payments/orders')
    .set('Authorization', `Bearer ${employerToken}`)
    .set('Idempotency-Key', key)
    .send({ jobPublicId, ...(simulation ? { simulation } : {}) });
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  // Deterministic fixture: the 5% test policy (a previous run may have
  // changed it). This is test setup only — admin changes are still audited.
  const testPolicy = { rateBp: 500, effectiveFrom: new Date(Date.now() - 3_600_000).toISOString() };
  await prisma.platformConfig.upsert({
    where: { key: 'PAYMENT_COMMISSION_POLICY' },
    create: { key: 'PAYMENT_COMMISSION_POLICY', valueJson: testPolicy as never, scope: 'GLOBAL', version: 1 },
    update: { valueJson: testPolicy as never, version: { increment: 1 } },
  });

  const phones = Object.values(P).map((p) => `'${p}'`).join(',');
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
    await tx.$executeRawUnsafe(
      `DELETE pa FROM payout_attempt pa JOIN payout po ON po.id = pa.payout_id JOIN payment_transaction pt ON pt.id = po.payment_transaction_id JOIN account a ON a.id = pt.recorded_by_account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE po FROM payout po JOIN payment_transaction pt ON pt.id = po.payment_transaction_id JOIN account a ON a.id = pt.recorded_by_account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE pr FROM payment_refund pr JOIN payment_transaction pt ON pt.id = pr.payment_transaction_id JOIN account a ON a.id = pt.recorded_by_account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE pe FROM payment_earning pe JOIN payment_transaction pt ON pt.id = pe.payment_transaction_id JOIN account a ON a.id = pt.recorded_by_account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE pt FROM payment_transaction pt JOIN account a ON a.id = pt.recorded_by_account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(`DELETE FROM payment_webhook_event`);
    await tx.$executeRawUnsafe(
      `DELETE FROM idempotency_key WHERE account_id IN (SELECT id FROM account WHERE phone IN (${phones}))`,
    );
    for (const tbl of [
      'job_work_day', 'job_skill', 'job_welfare', 'application', 'crew_member',
      'attendance_record', 'earning', 'job_staff_assignment',
    ]) {
      await tx.$executeRawUnsafe(
        `DELETE x FROM ${tbl} x JOIN job jj ON jj.id = x.job_id JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
      );
    }
    await tx.$executeRawUnsafe(
      `DELETE jj FROM job jj JOIN employer_profile ep ON ep.id = jj.employer_profile_id JOIN account a ON a.id = ep.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE FROM session WHERE account_id IN (SELECT id FROM account WHERE phone IN (${phones}))`,
    );
    await tx.$executeRawUnsafe(`DELETE FROM otp_challenge WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe(
      `DELETE FROM kyc_consent WHERE submission_id IN (SELECT ks.id FROM kyc_submission ks JOIN account a ON a.id = ks.account_id WHERE a.phone IN (${phones}))`,
    );
    await tx.$executeRawUnsafe(
      `DELETE FROM kyc_document WHERE submission_id IN (SELECT ks.id FROM kyc_submission ks JOIN account a ON a.id = ks.account_id WHERE a.phone IN (${phones}))`,
    );
    await tx.$executeRawUnsafe(
      `DELETE ks FROM kyc_submission ks JOIN account a ON a.id = ks.account_id WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(
      `DELETE FROM account WHERE phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  });

  const catalog = await http().get('/api/v1/catalog').expect(200);
  areaId = catalog.body.data.areas[0].publicId;
  categoryId = catalog.body.data.categories[0].publicId;
  const welfare = await http().get('/api/v1/welfare/catalog').expect(200);
  welfareCode = welfare.body.data[0].code;

  employerToken = await register(P.employer);
  await http()
    .post('/api/v1/me/onboarding')
    .set('Authorization', `Bearer ${employerToken}`)
    .send({
      role: 'employer',
      orgName: 'Phase1 Employer',
      contactName: 'Owner',
      city: 'Coimbatore',
      areaId,
      addressLine: '12 Test Street',
    })
    .expect(201);
  await verifyKyc(P.employer, 'EMP');
  employerToken = await register(P.employer);

  workerToken = await register(P.worker);
  await http()
    .post('/api/v1/me/onboarding')
    .set('Authorization', `Bearer ${workerToken}`)
    .send({ role: 'worker', fullName: 'Phase1 Worker', city: 'Coimbatore', areaId })
    .expect(201);
  await verifyKyc(P.worker, 'WRK');
  workerToken = await register(P.worker);

  adminToken = await register(P.admin);
});

afterAll(async () => {
  await app.close();
});

describe('Phase 1 — commission and collection', () => {
  let job1: { jobPublicId: string; earningIds: string[] };
  beforeAll(async () => {
    job1 = await makeJob('success', '2026-11-01');
  });

  it('preview snapshots 5% commission: ₹1,000 → ₹50 / ₹950', async () => {
    const res = await http()
      .get(`/api/v1/payments/orders/preview?jobPublicId=${job1.jobPublicId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    expect(res.body.data.grossPaise).toBe(100_000);
    expect(res.body.data.commissionPaise).toBe(5_000);
    expect(res.body.data.netPaise).toBe(95_000);
    expect(res.body.data.totalPaise).toBe(100_000);
    expect(res.body.data.commissionRateBp).toBe(500);
    expect(res.body.data.collectable).toBe(true);
  });

  it('creates one order, confirms it, and pays out each allocation', async () => {
    const created = await order(job1.jobPublicId, 'phase1-job1-order').expect(201);
    expect(created.body.data.status).toBe('PENDING');
    expect(created.body.data.amountPaise).toBe(100_000);

    // Same Idempotency-Key replays the same order (no duplicate charge).
    const replay = await order(job1.jobPublicId, 'phase1-job1-order').expect(201);
    expect(replay.body.data.publicId).toBe(created.body.data.publicId);

    const confirmed = await http()
      .post(`/api/v1/payments/orders/${created.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    expect(confirmed.body.data.status).toBe('PAID');
    expect(confirmed.body.data.payouts?.[0]?.status).toBe('PAID');

    const earning = await prisma.earning.findFirstOrThrow({
      where: { job: { publicId: job1.jobPublicId } },
    });
    expect(earning.status).toBe('PAID');
    expect(earning.commissionPaise?.toString()).toBe('5000');
    expect(earning.netPayablePaise?.toString()).toBe('95000');

    const payouts = await prisma.payout.findMany({ where: { earningId: earning.id } });
    expect(payouts).toHaveLength(1);
    expect(payouts[0].amountPaise.toString()).toBe('95000');
    expect(payouts[0].status).toBe('PAID');

    // A second successful collection for the same job is refused.
    await order(job1.jobPublicId, 'phase1-job1-order-2').expect(409);
  });

  it('records commission on manual settlement with no payout rows', async () => {
    const job6 = await makeJob('manual', '2026-11-20');
    const res = await http()
      .post('/api/v1/earnings/mark-paid')
      .set('Authorization', `Bearer ${employerToken}`)
      .set('Idempotency-Key', 'phase1-manual-settle')
      .send({
        earningIds: job6.earningIds,
        reference: 'MANUAL-UTR-123456',
        totalPaise: 100_000,
        currency: 'INR',
      })
      .expect(201);
    expect(res.body.data.status).toBe('PAID');

    const txn = await prisma.paymentTransaction.findUniqueOrThrow({
      where: { publicId: res.body.data.publicId },
      include: { payouts: true, earnings: true },
    });
    expect(txn.kind).toBe('MANUAL_SETTLEMENT');
    expect(txn.commissionPaise.toString()).toBe('5000');
    expect(txn.payouts).toHaveLength(0);
    expect(txn.earnings[0].netPaise?.toString()).toBe('95000');
  });
});

describe('Phase 1 — failures, refunds, authorization', () => {
  it('a failed collection leaves earnings approved and allows a retry', async () => {
    const job2 = await makeJob('failure', '2026-11-05');
    const created = await order(job2.jobPublicId, 'phase1-job2-fail', {
      collection: 'FAILURE',
    }).expect(201);
    const failed = await http()
      .post(`/api/v1/payments/orders/${created.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    expect(failed.body.data.status).toBe('FAILED');

    const earning = await prisma.earning.findFirstOrThrow({
      where: { job: { publicId: job2.jobPublicId } },
    });
    expect(earning.status).toBe('APPROVED');

    const retry = await order(job2.jobPublicId, 'phase1-job2-retry').expect(201);
    const ok = await http()
      .post(`/api/v1/payments/orders/${retry.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    expect(ok.body.data.status).toBe('PAID');
  });

  it('refunds only while no payout is paid, and returns earnings to APPROVED', async () => {
    const job3 = await makeJob('refund', '2026-11-10');
    const created = await order(job3.jobPublicId, 'phase1-job3-order', {
      collection: 'SUCCESS',
      payout: 'PENDING',
    }).expect(201);
    await http()
      .post(`/api/v1/payments/orders/${created.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);

    const refund = await http()
      .post(`/api/v1/admin/payments/orders/${created.body.data.publicId}/refund`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Phase 1 test refund' })
      .expect(201);
    expect(refund.body.data.status).toBe('REFUNDED');

    const earning = await prisma.earning.findFirstOrThrow({
      where: { job: { publicId: job3.jobPublicId } },
    });
    expect(earning.status).toBe('APPROVED');
    const payout = await prisma.payout.findFirstOrThrow({ where: { earningId: earning.id } });
    expect(payout.status).toBe('REVERSED');

    // A second refund is refused.
    await http()
      .post(`/api/v1/admin/payments/orders/${created.body.data.publicId}/refund`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Phase 1 duplicate refund' })
      .expect(409);
  });

  it('refuses to refund a collection whose payout is already PAID', async () => {
    const job4 = await makeJob('paid-refund', '2026-11-15');
    const created = await order(job4.jobPublicId, 'phase1-job4-order').expect(201);
    await http()
      .post(`/api/v1/payments/orders/${created.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    await http()
      .post(`/api/v1/admin/payments/orders/${created.body.data.publicId}/refund`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Should be refused' })
      .expect(409);
  });

  it('workers cannot create collection orders', async () => {
    const job5 = await makeJob('authz', '2026-11-18');
    await http()
      .post('/api/v1/payments/orders')
      .set('Authorization', `Bearer ${workerToken}`)
      .set('Idempotency-Key', 'phase1-worker-forbidden')
      .send({ jobPublicId: job5.jobPublicId })
      .expect(403);
  });
});

describe('Phase 1 — commission configuration', () => {
  it('a rate change applies to new earnings only (snapshots are immutable)', async () => {
    const wp = await prisma.workerProfile.findFirstOrThrow({ where: { account: { phone: P.worker } } });
    const before = await prisma.earning.findFirstOrThrow({
      where: { workerProfileId: wp.id, commissionRateBp: 500 },
      orderBy: { id: 'asc' },
    });
    await http()
      .put('/api/v1/admin/config/PAYMENT_COMMISSION_POLICY')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ value: { rateBp: 1000, effectiveFrom: new Date(Date.now() - 60_000).toISOString() } })
      .expect(200);

    const job = await makeJob('rate-10', '2026-11-22');
    const preview = await http()
      .get(`/api/v1/payments/orders/preview?jobPublicId=${job.jobPublicId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    expect(preview.body.data.commissionRateBp).toBe(1000);
    expect(preview.body.data.commissionPaise).toBe(10_000);
    expect(preview.body.data.netPaise).toBe(90_000);

    const after = await prisma.earning.findUniqueOrThrow({ where: { id: before.id } });
    expect(after.commissionRateBp).toBe(500);
    expect(after.commissionPaise?.toString()).toBe('5000');

    // restore the 5% test policy
    await http()
      .put('/api/v1/admin/config/PAYMENT_COMMISSION_POLICY')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ value: { rateBp: 500, effectiveFrom: new Date(Date.now() - 60_000).toISOString() } })
      .expect(200);
  });

  it('rejects an invalid commission rate', async () => {
    await http()
      .put('/api/v1/admin/config/PAYMENT_COMMISSION_POLICY')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ value: { rateBp: 20_000, effectiveFrom: new Date().toISOString() } })
      .expect(422);
  });
});
