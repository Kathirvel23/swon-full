import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Self-serve account deletion (Play Store requirement, 2026-10-23).
 *
 * Proves the store-facing promise end to end against the REAL test database:
 * the literal confirmation is mandatory, the profile is anonymised, the images
 * are erased, sessions are revoked, the phone is tombstoned (kept reserved),
 * an audit row is written and a replay is idempotent.
 */
const PD = '+919000000123';
const PHONES = [PD];

let app: INestApplication;
let prisma: PrismaService;

const http = () => request(app.getHttpServer());

async function wipe(phones: string[]): Promise<void> {
  const list = phones.map((p) => `'${p}'`).join(',');
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
    await tx.$executeRawUnsafe(`DELETE FROM account WHERE phone IN (${list})`);
    await tx.$executeRawUnsafe(`DELETE FROM otp_challenge WHERE phone IN (${list})`);
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  });
}

async function requestOtp(phone: string) {
  const res = await http().post('/api/v1/auth/otp/request').send({ phone }).expect(201);
  return res.body.data as { challengeId: string; devCode: string };
}

async function verifyOtp(challengeId: string, code: string) {
  const res = await http().post('/api/v1/auth/otp/verify').send({ challengeId, code }).expect(201);
  return res.body.data as { accessToken: string; account: { publicId: string } };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  await wipe(PHONES);
});

afterAll(async () => {
  await app.close();
});

describe('Self-serve account deletion (e2e, real DB)', () => {
  it('requires the explicit confirmation literal and a valid token', async () => {
    const { challengeId, devCode } = await requestOtp(PD);
    const login = await verifyOtp(challengeId, devCode);
    const token = login.accessToken;

    await http().post('/api/v1/me/delete-account').expect(401);
    await http()
      .post('/api/v1/me/delete-account')
      .set('Authorization', `Bearer ${token}`)
      .send({ confirm: 'yes' })
      .expect(422);
    await http()
      .post('/api/v1/me/delete-account')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(422);

    const untouched = await prisma.account.findUnique({ where: { phone: PD } });
    expect(untouched).toBeTruthy();
    expect(untouched!.status).toBe('PENDING_VERIFICATION');
    expect(untouched!.closedAt).toBeNull();
  });

  it('deletes: anonymised, sessions revoked, phone tombstoned, audited, replay-safe', async () => {
    const { challengeId, devCode } = await requestOtp(PD);
    const login = await verifyOtp(challengeId, devCode);
    const token = login.accessToken;
    const publicId = login.account.publicId;

    const catalog = await http().get('/api/v1/catalog').expect(200);
    await http()
      .post('/api/v1/me/onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({
        role: 'worker',
        fullName: 'Deletion Fixture',
        city: 'Coimbatore',
        areaId: catalog.body.data.areas[0].publicId,
        workType: 'DAILY',
      })
      .expect(201);

    const before = await prisma.account.findUnique({
      where: { publicId },
      include: { workerProfile: true },
    });
    expect(before!.phone).toBe(PD);
    expect(before!.status).toBe('ACTIVE');
    expect(before!.workerProfile!.fullName).toBe('Deletion Fixture');

    const res = await http()
      .post('/api/v1/me/delete-account')
      .set('Authorization', `Bearer ${token}`)
      .send({ confirm: 'DELETE' })
      .expect(201);
    expect(res.body.data.deleted).toBe(true);
    expect(res.body.data.alreadyDeleted).toBe(false);

    const after = await prisma.account.findUnique({
      where: { publicId },
      include: { workerProfile: true, sessions: true },
    });
    expect(after!.status).toBe('CLOSED');
    expect(after!.closedAt).toBeTruthy();
    expect(after!.phone.startsWith('deleted+')).toBe(true);
    expect(after!.workerProfile!.fullName).toBe('Deleted user');
    expect(after!.workerProfile!.photoStorageKey).toBeNull();
    expect(after!.workerProfile!.city).toBeNull();
    expect(after!.workerProfile!.recipientRef).toBeNull();
    expect(after!.sessions.filter((s) => s.revokedAt === null).length).toBe(0);

    const audits = await prisma.auditLog.count({
      where: { entityPublicId: publicId, action: 'ACCOUNT_DELETED_SELF' },
    });
    expect(audits).toBe(1);

    // Idempotent replay: the guard is stateless JWT verification, so the same
    // token may still be accepted within its TTL — the second call must be a
    // no-op that reports success, never a second anonymisation or audit row.
    const replay = await http()
      .post('/api/v1/me/delete-account')
      .set('Authorization', `Bearer ${token}`)
      .send({ confirm: 'DELETE' });
    if (replay.status === 201) {
      expect(replay.body.data.alreadyDeleted).toBe(true);
    } else {
      expect(replay.status).toBe(401);
    }
    const auditsAfter = await prisma.auditLog.count({
      where: { entityPublicId: publicId, action: 'ACCOUNT_DELETED_SELF' },
    });
    expect(auditsAfter).toBe(1);

    // the tombstoned number is free again for a brand-new registration
    const fresh = await prisma.account.findUnique({ where: { phone: PD } });
    expect(fresh).toBeNull();
  });
});
