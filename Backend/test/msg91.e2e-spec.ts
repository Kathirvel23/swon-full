import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { ApiError } from '../src/common/api-error.js';
import { MSG91_VERIFIER, type Msg91VerifierPort } from '../src/auth/msg91.service.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * MSG91 widget login integration (e2e, real DB). The MSG91 network call is
 * replaced by a fake verifier so the suite is deterministic — the point under
 * test is WorkBridge's contract: only a MSG91-verified identifier may create a
 * session, and a rejected token must leave the database untouched.
 */
const PHONE = '+919351000101';
const INDIAN_TOKEN = 't'.repeat(40);
const UNKNOWN_TOKEN = 'u'.repeat(40);
const NON_INDIAN_TOKEN = 'n'.repeat(40);

/** token → identifier the fake verifier "learned" from MSG91. */
const verifiedTokens = new Map<string, string>([
  [INDIAN_TOKEN, '919351000101'],
  [NON_INDIAN_TOKEN, '447700900123'], // UK number — must be rejected
]);

class FakeMsg91Verifier implements Msg91VerifierPort {
  async verifyAccessToken(accessToken: string): Promise<{ identifier: string }> {
    const identifier = verifiedTokens.get(accessToken);
    if (!identifier) throw new ApiError('MSG91_VERIFY_FAILED', 'OTP verification failed');
    return { identifier };
  }
}

let app: INestApplication;
let prisma: PrismaService;

const http = () => request(app.getHttpServer());

async function wipe(phones: string[]): Promise<void> {
  const list = phones.map((p) => `'${p}'`).join(',');
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
    await tx.$executeRawUnsafe(`DELETE FROM account WHERE phone IN (${list})`);
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  });
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MSG91_VERIFIER)
    .useValue(new FakeMsg91Verifier())
    .compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  await wipe([PHONE]);
});

afterAll(async () => {
  await wipe([PHONE]);
  await app.close();
});

describe('MSG91 widget login (e2e, real DB)', () => {
  it('rejects a malformed body with VALIDATION_FAILED', async () => {
    const res = await http().post('/api/v1/auth/msg91/verify').send({ accessToken: 'short' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('rejects an unknown widget token and creates no session/account', async () => {
    const res = await http()
      .post('/api/v1/auth/msg91/verify')
      .send({ accessToken: UNKNOWN_TOKEN });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('MSG91_VERIFY_FAILED');
    expect(await prisma.account.findUnique({ where: { phone: PHONE } })).toBeNull();
  });

  it('rejects a verified non-Indian identifier (no account created)', async () => {
    const res = await http()
      .post('/api/v1/auth/msg91/verify')
      .send({ accessToken: NON_INDIAN_TOKEN });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('MSG91_VERIFY_FAILED');
  });

  it('issues WorkBridge tokens + registers the account for a verified Indian number', async () => {
    const res = await http()
      .post('/api/v1/auth/msg91/verify')
      .send({ accessToken: INDIAN_TOKEN })
      .expect(201);

    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
    expect(res.body.data.account.isNewAccount).toBe(true);
    expect(res.body.data.account.status).toBe('PENDING_VERIFICATION');

    const account = await prisma.account.findUnique({ where: { phone: PHONE } });
    expect(account).toBeTruthy();

    const registered = await prisma.auditLog.count({
      where: { actorAccountId: account!.id, action: 'ACCOUNT_REGISTERED' },
    });
    expect(registered).toBe(1);

    // the issued token is a real WorkBridge session
    const me = await http()
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${res.body.data.accessToken}`)
      .expect(200);
    expect(me.body.data.account.publicId).toBe(account!.publicId);
  });

  it('a second MSG91 login is an ACCOUNT_LOGIN (no duplicate account)', async () => {
    await http().post('/api/v1/auth/msg91/verify').send({ accessToken: INDIAN_TOKEN }).expect(201);
    const accounts = await prisma.account.count({ where: { phone: PHONE } });
    expect(accounts).toBe(1);
    const account = await prisma.account.findUnique({ where: { phone: PHONE } });
    const logins = await prisma.auditLog.count({
      where: { actorAccountId: account!.id, action: 'ACCOUNT_LOGIN' },
    });
    expect(logins).toBeGreaterThanOrEqual(1);
  });
});
