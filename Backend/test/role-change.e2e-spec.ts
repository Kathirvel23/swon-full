import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Switch role (conversion) — owner decision: the user gives a reason and the
 * role flips immediately. No approval queue.
 *
 * Covered here: worker → employer flips `account.role` on the spot, creates the
 * employer profile from what the worker already has, keeps the OLD profile
 * (earnings/history survive), writes the audit row, and a fresh login carries
 * the new role. Then employer → worker flips back and records the work kind.
 */

const rnd = String(Date.now()).slice(-6);
const P = {
  worker: `+9196${rnd}11`,
  admin: `+9196${rnd}12`,
};
const ADMIN_PHONE = P.admin;

let app: INestApplication;
let prisma: PrismaService;
let workerToken = '';
let adminToken = '';
let workerAccountId = 0n;
let requestPublicId = '';

const http = () => request(app.getHttpServer());

async function login(phone: string): Promise<string> {
  const req = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  const verify = await http()
    .post('/api/v1/auth/otp/verify')
    .send({ challengeId: req.body.data.challengeId, code: req.body.data.devCode })
    .expect(201);
  return verify.body.data.accessToken as string;
}

beforeAll(async () => {
  process.env.ADMIN_PHONES = `${ADMIN_PHONE}`;
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  workerToken = await login(P.worker);
  const account = await prisma.account.findFirstOrThrow({
    where: { phone: { endsWith: P.worker.slice(-10) } },
  });
  workerAccountId = account.id;
  await prisma.account.update({
    where: { id: account.id },
    data: { role: 'worker', status: 'ACTIVE' },
  });
  // Worker profile with an area — the conversion copies name/city/area across.
  const area = await prisma.area.findFirstOrThrow({ where: { city: 'Coimbatore' } });
  await prisma.workerProfile.create({
    data: { accountId: account.id, fullName: `Switch worker ${rnd}`, city: 'Coimbatore', areaId: area.id },
  });
  // Role lives in the token, so mint again after the direct write.
  workerToken = await login(P.worker);

  await login(ADMIN_PHONE);
  const admin = await prisma.account.findFirstOrThrow({
    where: { phone: { endsWith: ADMIN_PHONE.slice(-10) } },
  });
  await prisma.account.update({ where: { id: admin.id }, data: { role: 'admin', status: 'ACTIVE' } });
  adminToken = await login(ADMIN_PHONE);
});

afterAll(async () => {
  await app?.close();
});

describe('switch role (self-serve)', () => {
  it('worker → employer flips the role at once and keeps the reason', async () => {
    const res = await http()
      .post('/api/v1/me/role-change')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ toRole: 'employer', reason: 'I have started hiring for my own shop' })
      .expect(201);

    expect(res.body.data.toRole).toBe('employer');
    expect(res.body.data.status).toBe('APPROVED');
    expect(res.body.data.reason).toBe('I have started hiring for my own shop');
    requestPublicId = res.body.data.publicId;

    const account = await prisma.account.findUniqueOrThrow({
      where: { id: workerAccountId },
      include: { workerProfile: true, employerProfile: true },
    });
    expect(account.role).toBe('employer');
    expect(account.employerProfile?.orgName).toBe(`Switch worker ${rnd}`);
    // history survives the switch
    expect(account.workerProfile?.fullName).toBe(`Switch worker ${rnd}`);

    const audit = await prisma.auditLog.findFirst({
      where: { action: 'ROLE_CHANGE_SELF', entityPublicId: account.publicId },
      orderBy: { id: 'desc' },
    });
    expect(audit?.actorRole).toBe('WORKER');
  });

  it('a fresh login carries the new role (employer-only route opens)', async () => {
    const token = await login(P.worker);
    // /jobs/mine is @Roles('employer'): a worker-shaped token would 403 here.
    await http().get('/api/v1/jobs/mine').set('Authorization', `Bearer ${token}`).expect(200);
  });

  it('the switch is the latest, already-approved record', async () => {
    const res = await http()
      .get('/api/v1/me/role-change')
      .set('Authorization', `Bearer ${workerToken}`)
      .expect(200);
    expect(res.body.data.request.publicId).toBe(requestPublicId);
    expect(res.body.data.request.status).toBe('APPROVED');
  });

  it('employer → worker flips back, records the work kind, keeps the employer profile', async () => {
    const token = await login(P.worker);
    const res = await http()
      .post('/api/v1/me/role-change')
      .set('Authorization', `Bearer ${token}`)
      .send({ toRole: 'worker', reason: 'Back to taking shifts this month', workType: 'CONTRACT' })
      .expect(201);
    expect(res.body.data.status).toBe('APPROVED');

    const account = await prisma.account.findUniqueOrThrow({
      where: { id: workerAccountId },
      include: { workerProfile: true, employerProfile: true },
    });
    expect(account.role).toBe('worker');
    expect(account.workerProfile?.workType).toBe('CONTRACT');
    expect(account.employerProfile).not.toBeNull();
  });

  it('an approved switch cannot be decided again from the admin queue', async () => {
    await http()
      .post(`/api/v1/admin/role-changes/${requestPublicId}/decide`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'REJECTED' })
      .expect(409);
  });
});
