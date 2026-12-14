import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ReferralsService } from '../src/referrals/referrals.service.js';

/**
 * Referral program v1.
 *
 * The promise being tested: a worker shares a code, a friend claims it, and the
 * money only turns real when the friend *works* (first approved shift) — with a
 * hard monthly ceiling and no double payout, ever.
 *
 * The attendance → reward wiring is exercised in attendance.e2e-spec (the
 * approve path); here the domain method is called directly so the money rules
 * (PENDING → EARNED, idempotency, cap) can be asserted precisely.
 */

// Test-only numbers; the suite deletes every row it creates by phone.
const PHONES = {
  referrer: '+919876530001',
  referee: '+919876530002',
  second: '+919876530003',
};

let app: INestApplication;
let prisma: PrismaService;
let referrals: ReferralsService;
let referrerToken = '';
let refereeToken = '';
let secondToken = '';
let referrerAccountId = 0n;
let refereeAccountId = 0n;
let secondAccountId = 0n;
let code = '';

const http = () => request(app.getHttpServer());

async function login(phone: string): Promise<string> {
  const req = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  const verify = await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
  return verify.body.data.accessToken as string;
}

/**
 * SETUP shortcut: role + ACTIVE written directly, then a fresh token minted.
 * The full role-selection/KYC journey is proven in auth/kyc/journey specs; this
 * suite is about referral money only.
 */
async function workerAccount(phone: string): Promise<{ token: string; accountId: bigint }> {
  await login(phone); // creates the account
  const account = await prisma.account.findUniqueOrThrow({ where: { phone } });
  await prisma.account.update({ where: { id: account.id }, data: { role: 'worker', status: 'ACTIVE' } });
  return { token: await login(phone), accountId: account.id };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  referrals = app.get(ReferralsService);

  const phones = Object.values(PHONES).map((p) => `'${p}'`).join(',');
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
    await tx.$executeRawUnsafe(
      `DELETE rr FROM referral_reward rr JOIN account a ON a.id IN (rr.referrer_account_id, rr.referee_account_id) WHERE a.phone IN (${phones})`,
    );
    await tx.$executeRawUnsafe(`UPDATE account SET referred_by_account_id = NULL WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe(`DELETE FROM account WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe(`DELETE FROM otp_challenge WHERE phone IN (${phones})`);
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  });

  const a = await workerAccount(PHONES.referrer);
  referrerToken = a.token;
  referrerAccountId = a.accountId;
  const b = await workerAccount(PHONES.referee);
  refereeToken = b.token;
  refereeAccountId = b.accountId;
  const c = await workerAccount(PHONES.second);
  secondToken = c.token;
  secondAccountId = c.accountId;
});

afterAll(async () => {
  await app.close();
});

describe('referral codes', () => {
  it('every account gets a readable code and the current rules', async () => {
    const res = await http()
      .get('/api/v1/referrals/me')
      .set('Authorization', `Bearer ${referrerToken}`)
      .expect(200);
    code = res.body.data.code;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/); // no I/O/0/1 — it is read over the phone
    expect(res.body.data.shareUrl).toContain(code);
    expect(res.body.data.rules.signupPaise).toBeGreaterThan(0);
    expect(res.body.data.rules.gigPaise).toBeGreaterThan(0);
    expect(res.body.data.earnedPaise).toBe(0);
    expect(res.body.data.invited).toBe(0);
  });

  it('the code is stable — asking twice returns the same one', async () => {
    const again = await http()
      .get('/api/v1/referrals/me')
      .set('Authorization', `Bearer ${referrerToken}`)
      .expect(200);
    expect(again.body.data.code).toBe(code);
  });

  it('a made-up code is refused (404)', async () => {
    await http()
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${refereeToken}`)
      .send({ code: 'ZZZZZZ' })
      .expect(404);
  });

  it('you cannot claim your own code (422)', async () => {
    await http()
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${referrerToken}`)
      .send({ code })
      .expect(422);
  });

  it('claiming a real code links the accounts and parks the bonus as PENDING', async () => {
    const res = await http()
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${refereeToken}`)
      .send({ code: code.toLowerCase() }) // case-insensitive on purpose
      .expect(201);
    expect(res.body.data.linked).toBe(true);
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.rewardPaise).toBeGreaterThan(0);

    const row = await prisma.referralReward.findFirstOrThrow({
      where: { refereeAccountId, kind: 'SIGNUP' },
    });
    expect(row.status).toBe('PENDING');
    expect(Number(row.referrerAccountId)).toBe(Number(referrerAccountId));
  });

  it('a second code cannot be attached to the same account (409)', async () => {
    const other = await http()
      .get('/api/v1/referrals/me')
      .set('Authorization', `Bearer ${secondToken}`)
      .expect(200);
    await http()
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${refereeToken}`)
      .send({ code: other.body.data.code })
      .expect(409);
  });
});

describe('rewards release only on real work', () => {
  it('a PENDING bonus pays nothing until the invited worker finishes a shift', async () => {
    const before = await http()
      .get('/api/v1/referrals/me')
      .set('Authorization', `Bearer ${referrerToken}`)
      .expect(200);
    expect(before.body.data.earnedPaise).toBe(0);
    expect(before.body.data.pendingPaise).toBeGreaterThan(0);
  });

  it('first approved shift turns SIGNUP + FIRST_GIG into EARNED', async () => {
    const out = await referrals.onShiftApproved(refereeAccountId);
    expect(out.granted).toBe(2);
    expect(out.amountPaise).toBeGreaterThan(0);

    const rows = await prisma.referralReward.findMany({ where: { refereeAccountId } });
    const signup = rows.find((r) => r.kind === 'SIGNUP');
    const gig = rows.find((r) => r.kind === 'FIRST_GIG');
    expect(signup?.status).toBe('EARNED');
    expect(gig?.status).toBe('EARNED');
    expect(gig?.approvedAt).toBeTruthy();

    const me = await http()
      .get('/api/v1/referrals/me')
      .set('Authorization', `Bearer ${referrerToken}`)
      .expect(200);
    expect(me.body.data.earnedPaise).toBe(signup!.amountPaise + gig!.amountPaise);
    expect(me.body.data.invited).toBe(1);
  });

  it('approving another shift never pays the same friend twice', async () => {
    const again = await referrals.onShiftApproved(refereeAccountId);
    expect(again.granted).toBe(0);
    const count = await prisma.referralReward.count({
      where: { refereeAccountId, kind: 'FIRST_GIG' },
    });
    expect(count).toBe(1);
  });

  it('the monthly cap stops the money and records a REJECTED attempt', async () => {
    const saved = process.env.REFERRAL_MONTHLY_CAP_PAISE;
    process.env.REFERRAL_MONTHLY_CAP_PAISE = '100';
    try {
      const cap = await http()
        .get('/api/v1/referrals/me')
        .set('Authorization', `Bearer ${referrerToken}`)
        .expect(200);
      expect(cap.body.data.capRemainingPaise).toBe(0); // already over the tiny test cap

      await http()
        .post('/api/v1/referrals/claim')
        .set('Authorization', `Bearer ${secondToken}`)
        .send({ code })
        .expect(201);

      const out = await referrals.onShiftApproved(secondAccountId);
      expect(out.granted).toBe(0);
      const rejected = await prisma.referralReward.findFirstOrThrow({
        where: { refereeAccountId: secondAccountId, kind: 'FIRST_GIG' },
      });
      expect(rejected.status).toBe('REJECTED');
      expect(rejected.amountPaise).toBe(0);
    } finally {
      if (saved === undefined) delete process.env.REFERRAL_MONTHLY_CAP_PAISE;
      else process.env.REFERRAL_MONTHLY_CAP_PAISE = saved;
    }
  });
});
