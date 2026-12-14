import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PayoutQueueService } from '../src/payments/payout-queue.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { verifyEmployerByPhone } from './support/verify-employer.js';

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
  // These scenarios predate the proof-photo gate; the gate itself is proven
  // in test/attendance.e2e-spec.ts, so keep the legacy flow unblocked here.
  process.env.ATTENDANCE_PROOF_REQUIRED = 'false';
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
  await verifyEmployerByPhone(prisma, P.employer);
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
    // P0-3: the webhook only records work — no transfer runs inside the request.
    expect(confirmed.body.data.payouts?.[0]?.status).toBe('PENDING');

    const earning = await prisma.earning.findFirstOrThrow({
      where: { job: { publicId: job1.jobPublicId } },
    });
    expect(earning.status).toBe('PROCESSING'); // not paid until the queue runs
    expect(earning.commissionPaise?.toString()).toBe('5000');
    expect(earning.netPayablePaise?.toString()).toBe('95000');

    const payouts = await prisma.payout.findMany({ where: { earningId: earning.id } });
    expect(payouts).toHaveLength(1);
    expect(payouts[0].amountPaise.toString()).toBe('95000');
    expect(payouts[0].status).toBe('PENDING');
    expect(payouts[0].idempotencyKey).toBe(`po_${payouts[0].publicId}`);
    // The work item exists and is durable before any provider call.
    const queued = await prisma.payoutJob.findUniqueOrThrow({ where: { payoutId: payouts[0].id } });
    expect(queued.status).toBe('PENDING');

    // Drive the processor the way the deployment does.
    const queue = app.get(PayoutQueueService);
    await queue.tick();

    const paid = await prisma.payout.findFirstOrThrow({ where: { earningId: earning.id } });
    expect(paid.status).toBe('PAID');
    expect(paid.reconcileRequired).toBe(false);
    expect((await prisma.earning.findFirstOrThrow({ where: { id: earning.id } })).status).toBe('PAID');

    // Duplicate webhook delivery cannot create duplicate work: the unique
    // payout_job.payout_id is what enforces it, exercised here against real SQL.
    expect(await prisma.payout.count({ where: { earningId: earning.id } })).toBe(1);
    expect(await prisma.payoutJob.count({ where: { payoutId: paid.id } })).toBe(1);
    const replayInserted = await queue.enqueueInTransaction(prisma as never, [paid.id]);
    expect(replayInserted).toBe(0);
    expect(await prisma.payoutJob.count({ where: { payoutId: paid.id } })).toBe(1);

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

    // A repeat of the same refund is idempotent: the caller gets the existing
    // result instead of a second provider call (P0-2).
    const repeat = await http()
      .post(`/api/v1/admin/payments/orders/${created.body.data.publicId}/refund`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Phase 1 duplicate refund' })
      .expect(201);
    expect(repeat.body.data.status).toBe('REFUNDED');
    expect(await prisma.paymentRefund.count({ where: { transaction: { publicId: created.body.data.publicId } } })).toBe(1);
  });

  it('refuses to refund a collection whose payout is already PAID', async () => {
    const job4 = await makeJob('paid-refund', '2026-11-15');
    const created = await order(job4.jobPublicId, 'phase1-job4-order').expect(201);
    await http()
      .post(`/api/v1/payments/orders/${created.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    // The transfer happens in the queue, not in the webhook request.
    await app.get(PayoutQueueService).tick();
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

describe('Phase 2 — ledger and settlement reconciliation', () => {
  let ledgerRef = '';

  it('books the collection, the payout and the refund as balanced events', async () => {
    const job = await makeJob('ledger', '2026-11-25');
    const created = await order(job.jobPublicId, 'phase2-ledger-order').expect(201);
    await http()
      .post(`/api/v1/payments/orders/${created.body.data.publicId}/mock-confirm`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);
    await app.get(PayoutQueueService).tick();

    ledgerRef = created.body.data.publicId;
    const collection = await prisma.ledgerEvent.findUniqueOrThrow({
      where: { eventKey: `COLLECTION_CONFIRMED:${ledgerRef}` },
      include: { entries: true },
    });
    expect(collection.debitPaise).toBe(collection.creditPaise);
    expect(collection.entries).toHaveLength(3);

    const payout = await prisma.payout.findFirstOrThrow({
      where: { transaction: { publicId: ledgerRef } },
    });
    const payoutEvent = await prisma.ledgerEvent.findUniqueOrThrow({
      where: { eventKey: `PAYOUT_PAID:${payout.publicId}` },
    });
    expect(payoutEvent.debitPaise).toBe(payoutEvent.creditPaise);

    // The ledger is append-only at the database level.
    await expect(
      prisma.$executeRawUnsafe(`UPDATE ledger_entry SET amount_paise = 1 WHERE event_id = ${collection.id}`),
    ).rejects.toThrow();

    // Explorer view
    const explorer = await http()
      .get(`/api/v1/admin/ledger?reference=${ledgerRef}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(explorer.body.data).toHaveLength(1);
    expect(explorer.body.data[0].balanced).toBe(true);
  });

  it('imports a settlement, matches it, and refuses a duplicate import', async () => {
    const transaction = await prisma.paymentTransaction.findFirstOrThrow({
      where: { publicId: ledgerRef },
      select: { providerPaymentId: true, amountPaise: true },
    });
    const header =
      'settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency';
    // Unique per run: the suite is re-runnable against the same database.
    const settlementId = `stl_e2e_${Date.now()}`;
    const utr = `UTR-${Date.now()}`;
    const csv = [
      header,
      `${settlementId},2026-10-20,${utr},${transaction.providerPaymentId},${transaction.amountPaise},0,0,${transaction.amountPaise},INR`,
      `${settlementId},2026-10-20,${utr},pay_never_seen,50000,0,0,50000,INR`,
    ].join('\n');

    const imported = await http()
      .post('/api/v1/admin/reconciliation/imports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ provider: 'mock', csv, fileName: 'e2e.csv' })
      .expect(201);
    expect(imported.body.data.duplicate).toBe(false);

    const items = await http()
      .get('/api/v1/admin/reconciliation/items?limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const statuses = new Set(items.body.data.map((i: { status: string }) => i.status));
    expect(statuses.has('MATCHED')).toBe(true);
    expect(statuses.has('UNMATCHED_INTERNAL')).toBe(true);

    const repeat = await http()
      .post('/api/v1/admin/reconciliation/imports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ provider: 'mock', csv, fileName: 'e2e.csv' })
      .expect(201);
    expect(repeat.body.data.duplicate).toBe(true);

    const summary = await http()
      .get('/api/v1/admin/reconciliation/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(summary.body.data.provider.batches).toBeGreaterThanOrEqual(1);
    expect(summary.body.data.internal.collections).toBeGreaterThanOrEqual(1);
  });

  it('keeps imports and resolutions admin-only and requires a reason', async () => {
    const header =
      'settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency';
    const csv = `${header}\nstl_e2e_${Date.now()},2026-10-21,,pay_x,1000,0,0,1000,INR`;

    await http()
      .post('/api/v1/admin/reconciliation/imports')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ provider: 'mock', csv })
      .expect(403);

    const items = await http()
      .get('/api/v1/admin/reconciliation/items?status=UNMATCHED_INTERNAL&limit=1')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const target = items.body.data[0];
    expect(target).toBeDefined();

    await http()
      .post(`/api/v1/admin/reconciliation/items/${target.publicId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ resolution: 'ACCEPTED', note: 'no' })
      .expect(422);

    await http()
      .post(`/api/v1/admin/reconciliation/items/${target.publicId}/resolve`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ resolution: 'ACCEPTED', note: 'worker trying to resolve' })
      .expect(403);

    const ok = await http()
      .post(`/api/v1/admin/reconciliation/items/${target.publicId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ resolution: 'ACCEPTED', note: 'Provider settled a test order — reviewed' })
      .expect(200);
    expect(ok.body.data.resolution).toBe('ACCEPTED');
  });
});

describe('Phase 3 — adjustments, integrity sweep and monthly close', () => {
  it('posts a small adjustment through the API, idempotently, and refuses other roles', async () => {
    const key = `adj-e2e-${Date.now()}`;
    const payload = {
      type: 'EMPLOYER_RECEIVABLE_COLLECTED',
      amountPaise: '17500',
      referencePublicId: 'txn_manual_e2e',
      reason: 'Employer remitted the outstanding commission by bank transfer',
      idempotencyKey: key,
    };

    const created = await http()
      .post('/api/v1/admin/adjustments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201);
    expect(created.body.data.adjustment.status).toBe('POSTED');

    const event = await prisma.ledgerEvent.findUniqueOrThrow({
      where: { eventKey: `ADJUSTMENT:${key}` },
      include: { entries: true },
    });
    expect(event.debitPaise).toBe(event.creditPaise);
    expect(event.entries).toHaveLength(2);

    const replay = await http()
      .post('/api/v1/admin/adjustments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201);
    expect(replay.body.data.duplicate).toBe(true);
    expect(await prisma.ledgerEvent.count({ where: { eventKey: `ADJUSTMENT:${key}` } })).toBe(1);

    await http()
      .post('/api/v1/admin/adjustments')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ ...payload, idempotencyKey: `${key}-w` })
      .expect(403);
  });

  it('runs the integrity sweep, stores the run and leaves the ledger untouched', async () => {
    const before = await prisma.ledgerEntry.count();
    const res = await http()
      .post('/api/v1/admin/ledger-integrity/check')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dryRun: false })
      .expect(200);
    expect(res.body.data.issueCount).toBe(0);
    expect(await prisma.ledgerEntry.count()).toBe(before);

    const latest = await http()
      .get('/api/v1/admin/ledger-integrity/latest')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(latest.body.data.status).toBe('OK');
  });

  it('closes a past month, is idempotent, and exports a balanced CSV', async () => {
    const closed = await http()
      .post('/api/v1/admin/periods/2026-09/close')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(closed.body.data.status).toBe('CLOSED');

    const again = await http()
      .post('/api/v1/admin/periods/2026-09/close')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(again.body.data.idempotent).toBe(true);

    const csv = await http()
      .get('/api/v1/admin/periods/2026-09/export.csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(csv.text).toContain('TOTAL,0,');
    expect(csv.text).toContain('Asia/Kolkata');
  });
});

describe('Phase 11 QA — independent probes', () => {
  const FINANCE_ROUTES: Array<[string, string]> = [
    ['get', '/api/v1/admin/ledger'],
    ['get', '/api/v1/admin/finance/overview'],
    ['get', '/api/v1/admin/periods'],
    ['get', '/api/v1/admin/adjustments'],
    ['get', '/api/v1/admin/reconciliation/items'],
    ['get', '/api/v1/admin/ops-alerts'],
  ];

  it('denies finance reads to anonymous, worker and employer callers', async () => {
    for (const [method, path] of FINANCE_ROUTES) {
      await (http() as unknown as Record<string, (p: string) => request.Test>)[method]!(path).expect(401);
      await (http() as unknown as Record<string, (p: string) => request.Test>)[method]!(path)
        .set('Authorization', `Bearer ${workerToken}`)
        .expect(403);
      await (http() as unknown as Record<string, (p: string) => request.Test>)[method]!(path)
        .set('Authorization', `Bearer ${employerToken}`)
        .expect(403);
    }
  });

  it('rejects a malformed date filter instead of silently ignoring it', async () => {
    await http()
      .get('/api/v1/admin/ledger?from=not-a-date')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(422);
  });

  it('applies the overview date range to every figure it reports', async () => {
    const future = await http()
      .get('/api/v1/admin/finance/overview?from=2030-01-01')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(future.body.data.collections.count).toBe(0);
    // A range with no transactions cannot report paid payouts.
    expect(future.body.data.payouts.totalPaise).toBe('0');
  });

  it('reports the real count of collections missing from any statement', async () => {
    const res = await http()
      .get('/api/v1/admin/periods/2026-10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    // The suite imported a statement containing an unmatched provider row and
    // collections exist, so this figure must be computed, never hardcoded.
    expect(typeof res.body.data.exceptions.unmatchedInternalCollections).toBe('number');
    expect(res.body.data.exceptions.unmatchedInternalCollections).toBeGreaterThan(0);
  });

  it('keeps every posted ledger event internally consistent', async () => {
    const events = await prisma.ledgerEvent.findMany({ include: { entries: true } });
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(event.debitPaise).toBe(event.creditPaise);
      expect(event.entries.length).toBe(event.entryCount);
      const debits = event.entries
        .filter((e) => e.direction === 'DEBIT')
        .reduce((sum, e) => sum + e.amountPaise, 0n);
      expect(debits).toBe(event.debitPaise);
      for (const entry of event.entries) expect(entry.amountPaise).toBeGreaterThan(0n);
    }
  });

  it('collapses two concurrent adjustment requests with one idempotency key', async () => {
    const key = `qa-race-${Date.now()}`;
    const payload = {
      type: 'EMPLOYER_RECEIVABLE_COLLECTED',
      amountPaise: '600000', // above threshold → stays pending, no posting race
      referencePublicId: 'txn_qa_race',
      reason: 'Concurrent request probe for idempotency behaviour',
      idempotencyKey: key,
    };
    const [a, b] = await Promise.all([
      http().post('/api/v1/admin/adjustments').set('Authorization', `Bearer ${adminToken}`).send(payload),
      http().post('/api/v1/admin/adjustments').set('Authorization', `Bearer ${adminToken}`).send(payload),
    ]);
    expect([a.status, b.status].every((s) => s === 201)).toBe(true);
    expect(await prisma.financialAdjustment.count({ where: { idempotencyKey: key } })).toBe(1);
    expect(await prisma.ledgerEvent.count({ where: { eventKey: `ADJUSTMENT:${key}` } })).toBe(0);
  });

  it('refuses a malformed statement without creating a batch', async () => {
    const before = await prisma.providerSettlement.count();
    await http()
      .post('/api/v1/admin/reconciliation/imports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        provider: 'mock',
        csv: 'settlement_id,settlement_date\nstl_bad,2026-10-20',
      })
      .expect(422);
    expect(await prisma.providerSettlement.count()).toBe(before);
  });
});

describe('Phase 12 — two-person adjustment approval over HTTP', () => {
  const ADMIN_B = '+919000000112';
  let adminBToken = '';
  let adminBAccountId = 0n;

  beforeAll(async () => {
    adminBToken = await register(ADMIN_B);
    const account = await prisma.account.findUniqueOrThrow({ where: { phone: ADMIN_B } });
    adminBAccountId = account.id;
    expect(account.role).toBe('admin');
  });

  const requestAdjustment = (token: string, key: string, amountPaise = '600000') =>
    http()
      .post('/api/v1/admin/adjustments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'EMPLOYER_RECEIVABLE_COLLECTED',
        amountPaise,
        referencePublicId: 'txn_phase12',
        reason: 'Employer remitted outstanding commission — two-person approval probe',
        idempotencyKey: key,
      });

  it('posts only after a different admin approves, and records everything', async () => {
    const key = `p12-${Date.now()}`;
    const created = await requestAdjustment(adminToken, key).expect(201);
    expect(created.body.data.adjustment.status).toBe('PENDING_APPROVAL');
    const publicId = created.body.data.adjustment.publicId;

    // No ledger event exists while the request is pending.
    expect(await prisma.ledgerEvent.count({ where: { eventKey: `ADJUSTMENT:${key}` } })).toBe(0);

    // The requester cannot approve their own adjustment.
    const self = await http()
      .post(`/api/v1/admin/adjustments/${publicId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ note: 'approving myself' });
    expect(self.status).toBe(403);

    // A different admin can.
    const approved = await http()
      .post(`/api/v1/admin/adjustments/${publicId}/approve`)
      .set('Authorization', `Bearer ${adminBToken}`)
      .send({ note: 'Checked the bank statement — approved' })
      .expect(200);
    expect(approved.body.data.status).toBe('POSTED');

    const row = await prisma.financialAdjustment.findFirstOrThrow({ where: { idempotencyKey: key } });
    expect(row.approvedByAccountId).toBe(adminBAccountId);
    expect(row.postedAt).not.toBeNull();

    const event = await prisma.ledgerEvent.findUniqueOrThrow({
      where: { eventKey: `ADJUSTMENT:${key}` },
      include: { entries: { orderBy: { id: 'asc' } } },
    });
    expect(event.debitPaise).toBe(event.creditPaise);
    expect(event.debitPaise).toBe(600_000n);
    expect(event.entries.map((e) => `${e.direction}:${e.accountCode}`)).toEqual([
      'DEBIT:PLATFORM_CLEARING',
      'CREDIT:EMPLOYER_RECEIVABLE',
    ]);
    expect(event.entries.every((e) => e.amountPaise === 600_000n)).toBe(true);

    const audit = await prisma.auditLog.count({
      where: { entityType: 'ADJUSTMENT', entityPublicId: publicId, action: 'ADJUSTMENT_POSTED' },
    });
    expect(audit).toBe(1);

    // Re-approving a posted adjustment is refused and posts nothing new.
    await http()
      .post(`/api/v1/admin/adjustments/${publicId}/approve`)
      .set('Authorization', `Bearer ${adminBToken}`)
      .send({ note: 'again' })
      .expect(409);
    expect(await prisma.ledgerEvent.count({ where: { eventKey: `ADJUSTMENT:${key}` } })).toBe(1);
  });

  it('settles a concurrent approval race with exactly one posting', async () => {
    const key = `p12-race-${Date.now()}`;
    const created = await requestAdjustment(adminToken, key).expect(201);
    const publicId = created.body.data.adjustment.publicId;

    const [a, b] = await Promise.all([
      http()
        .post(`/api/v1/admin/adjustments/${publicId}/approve`)
        .set('Authorization', `Bearer ${adminBToken}`)
        .send({ note: 'race A' }),
      http()
        .post(`/api/v1/admin/adjustments/${publicId}/approve`)
        .set('Authorization', `Bearer ${adminBToken}`)
        .send({ note: 'race B' }),
    ]);
    const statuses = [a.status, b.status].sort((x, y) => x - y);
    expect(statuses).toEqual([200, 409]);
    expect(await prisma.ledgerEvent.count({ where: { eventKey: `ADJUSTMENT:${key}` } })).toBe(1);
  });

  it('rejects approval attempts from non-admins and keeps the request pending', async () => {
    const key = `p12-authz-${Date.now()}`;
    const created = await requestAdjustment(adminToken, key).expect(201);
    const publicId = created.body.data.adjustment.publicId;

    await http()
      .post(`/api/v1/admin/adjustments/${publicId}/approve`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ note: 'employer trying to approve' })
      .expect(403);
    await http()
      .post(`/api/v1/admin/adjustments/${publicId}/approve`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ note: 'worker trying to approve' })
      .expect(403);

    const row = await prisma.financialAdjustment.findFirstOrThrow({ where: { idempotencyKey: key } });
    expect(row.status).toBe('PENDING_APPROVAL');
    expect(await prisma.ledgerEvent.count({ where: { eventKey: `ADJUSTMENT:${key}` } })).toBe(0);
  });

  it('measures the read paths at a modest synthetic volume (single client)', async () => {
    // Seed read-path data directly: this measures query/report cost, not posting.
    const existing = await prisma.ledgerEvent.count();
    if (existing < 150) {
      // A month the close test never touches, and references unique per run, so
      // seeding can neither change period totals nor create duplicate-event noise.
      const day = new Date('2025-06-15T06:00:00Z');
      const runRef = `perf_${Date.now()}`;
      for (let i = 0; i < 120; i += 1) {
        await prisma.ledgerEvent.create({
          data: {
            eventKey: `PERF_PROBE:${Date.now()}:${i}`,
            eventType: 'COLLECTION_CONFIRMED',
            referenceType: 'PAYMENT',
            referencePublicId: `${runRef}_${i}`,
            debitPaise: 100_000n,
            creditPaise: 100_000n,
            entryCount: 2,
            source: 'BACKFILL',
            occurredAt: day,
            entries: {
              create: [
                { accountCode: 'PLATFORM_CLEARING', direction: 'DEBIT', amountPaise: 100_000n },
                { accountCode: 'WORKER_PAYABLE', direction: 'CREDIT', amountPaise: 100_000n },
              ],
            },
          },
        });
      }
    }

    const samples: Array<{ label: string; ms: number; events: number }> = [];
    const timed = async (label: string, run: () => Promise<unknown>) => {
      const started = Date.now();
      await run();
      const ms = Date.now() - started;
      samples.push({ label, ms, events: await prisma.ledgerEvent.count() });
      return ms;
    };

    const ledgerMs = await timed('ledger_list', () =>
      http().get('/api/v1/admin/ledger?limit=25').set('Authorization', `Bearer ${adminToken}`).expect(200),
    );
    const overviewMs = await timed('overview', () =>
      http().get('/api/v1/admin/finance/overview').set('Authorization', `Bearer ${adminToken}`).expect(200),
    );
    const reconMs = await timed('reconciliation_list', () =>
      http().get('/api/v1/admin/reconciliation/items?limit=25').set('Authorization', `Bearer ${adminToken}`).expect(200),
    );
    const sweepMs = await timed('integrity_sweep', () =>
      http().post('/api/v1/admin/ledger-integrity/check').set('Authorization', `Bearer ${adminToken}`).send({ dryRun: true }).expect(200),
    );

    // Loose sanity ceilings only — this is not a capacity claim.
    for (const ms of [ledgerMs, overviewMs, reconMs, sweepMs]) expect(ms).toBeLessThan(10_000);

    // Persist the measurements so the QA report can quote real numbers rather than
    // relying on console capture.
    const { writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const path = await import('node:path');
    writeFileSync(
      path.join(tmpdir(), 'swon-phase12-perf.json'),
      JSON.stringify({ at: new Date().toISOString(), samples }, null, 2),
    );
  });
});
