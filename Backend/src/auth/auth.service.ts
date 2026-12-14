import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AccountSummary, SessionDto } from '@workbridge/contracts';

import { ApiError } from '../common/api-error.js';
import { maskPhone, maskPhoneDisplay, sha256Hex } from '../common/crypto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { computeEmployerCompletePct } from '../profiles/completeness.js';
import { OtpService, type OtpChallengeRow } from './otp.service.js';
import {
  MSG91_VERIFIER,
  MSG91_WIDGET_OTP,
  type Msg91VerifierPort,
  type Msg91WidgetOtpPort,
} from './msg91.service.js';
import { SMS_PORT, type SmsChannel, type SmsPort } from './sms.service.js';
import { TokenService } from './token.service.js';

export interface RequestMeta {
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

/**
 * Auth orchestration (§11.1 verify → §14 /auth routes): find-or-create the
 * account on first login, mint rotating sessions, enforce account status
 * (SUSPENDED/CLOSED cannot obtain tokens), write audit + welcome notification.
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger('AUTH');
  private readonly rateBuckets = new Map<string, number[]>(); // in-memory IP window (§23)

  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly tokens: TokenService,
    @Inject(SMS_PORT) private readonly sms: SmsPort,
    @Inject(MSG91_VERIFIER) private readonly msg91: Msg91VerifierPort,
    @Inject(MSG91_WIDGET_OTP) private readonly widgetOtp: Msg91WidgetOtpPort,
    private readonly config: ConfigService,
  ) {}

  /** ADMIN_PHONES check shared by the recovery path. */
  /** OTP code length from config (OTP_LENGTH, 4–8) so the login field sizes to it. */
  private otpLength(): number {
    const n = this.config.get<number>('otp.length');
    return typeof n === 'number' && n >= 4 && n <= 8 ? n : 6;
  }

  private isAdminPhone(phone: string): boolean {
    return (this.config.get<string[]>('admin.phones') ?? []).includes(phone);
  }

  private recoveryCode(): string {
    const code = (this.config.get<string>('admin.recoveryCode') ?? '').trim();
    return code.length >= 16 ? code : '';
  }

  /** Constant-time compare; false unless a usable code is configured. */
  private matchesRecoveryCode(code: string): boolean {
    const expected = this.recoveryCode();
    if (!expected) return false;
    const a = createHash('sha256').update(code).digest();
    const b = createHash('sha256').update(expected).digest();
    return timingSafeEqual(a, b);
  }

  /**
   * Console sign-in without SMS: nginx adds `x-console-secret` to /api/ calls
   * that have already passed HTTP basic auth on admin.swon.in. The secret never
   * reaches the browser, so a direct API call without it is rejected.
   */
  async consoleLogin(secret: string | null, meta: RequestMeta) {
    const expected = (this.config.get<string>('admin.consoleSecret') ?? '').trim();
    const provided = (secret ?? '').trim();
    if (expected.length < 16 || provided.length === 0) {
      throw new ApiError('UNAUTHENTICATED', 'Console password sign-in is not enabled on this server');
    }
    const a = createHash('sha256').update(provided).digest();
    const b = createHash('sha256').update(expected).digest();
    if (!timingSafeEqual(a, b)) {
      throw new ApiError('UNAUTHENTICATED', 'Console sign-in is not allowed from this entry point');
    }
    const phone = (this.config.get<string[]>('admin.phones') ?? [])[0];
    if (!phone) throw new ApiError('SERVICE_UNAVAILABLE', 'No admin phone is configured');
    this.logger.warn(`Console password sign-in for ${maskPhone(phone)}`);
    return this.completeLogin(phone, meta);
  }

  /**
   * Username + password sign-in for the admin console (admin.swon.in).
   * Credentials live in env (ADMIN_LOGIN_USER / ADMIN_LOGIN_PASSWORD): no OTP,
   * no SMS/WhatsApp vendor. Both fields are compared in constant time and a
   * failed attempt counts against the same per-IP rate limit as OTP. Success
   * maps to the first ADMIN_PHONES number, so every existing admin rule
   * (role bootstrap, audit, session rotation) still applies unchanged.
   */
  async adminLogin(username: string, password: string, meta: RequestMeta) {
    this.checkRate(`${meta.ip ?? 'unknown'}|adminlogin`, 10);
    const expectedUser = (this.config.get<string>('admin.loginUser') ?? '').trim();
    const expectedPass = (this.config.get<string>('admin.loginPassword') ?? '').trim();
    if (expectedUser.length === 0 || expectedPass.length < 8) {
      throw new ApiError('SERVICE_UNAVAILABLE', 'Admin password sign-in is not configured on this server');
    }
    const userOk = this.safeEqualText(username.trim().toLowerCase(), expectedUser.toLowerCase());
    const passOk = this.safeEqualText(password, expectedPass);
    if (!userOk || !passOk) {
      this.logger.warn(`Admin password login failed from ${meta.ip ?? 'unknown'}`);
      throw new ApiError('UNAUTHENTICATED', 'Wrong username or password');
    }
    const phone = (this.config.get<string[]>('admin.phones') ?? [])[0];
    if (!phone) throw new ApiError('SERVICE_UNAVAILABLE', 'No admin phone is configured');
    await this.prisma.auditLog
      .create({
        data: {
          actorRole: 'ADMIN',
          action: 'ADMIN_PASSWORD_LOGIN',
          entityType: 'ACCOUNT',
          entityPublicId: phone,
        },
      })
      .catch(() => undefined);
    return this.completeLogin(phone, meta);
  }

  /** Constant-time string compare (hash first so lengths never leak). */
  private safeEqualText(a: string, b: string): boolean {
    const ha = createHash('sha256').update(a).digest();
    const hb = createHash('sha256').update(b).digest();
    return timingSafeEqual(ha, hb);
  }

  async requestOtp(phone: string, meta: RequestMeta, channel: SmsChannel = 'sms') {
    this.checkRate(meta.ip ?? 'unknown');
    // WhatsApp has two delivery routes. A registered template + sender number is
    // preferred (our own 4-digit code). With no template, fall back to the MSG91
    // OTP widget the mobile app already uses, which sends its own WhatsApp code —
    // that code is verified at MSG91, so the challenge carries the widget reqId.
    if (channel === 'whatsapp' && !this.whatsappTemplateConfigured() && this.widgetOtp.configured) {
      return this.requestWidgetOtp(phone);
    }
    try {
      const out = await this.otp.request(phone, (code) => this.sms.sendOtp(phone, code, channel));
      // mask + channel travel back so the login dialog can say "OTP sent to
      // +91 8*******11 on WhatsApp" without the client knowing the number.
      return { ...out, maskedPhone: maskPhoneDisplay(phone), channel, codeLength: this.otpLength() };
    } catch (error) {
      // Break-glass: with the SMS channel unavailable, an admin number still
      // gets a challenge so the console can accept the recovery code. Every
      // other number keeps the honest failure.
      if (!this.isAdminPhone(phone) || !this.recoveryCode()) throw error;
      const active = await this.otp.store.findActiveByPhone(phone, 'LOGIN');
      if (!active) throw error;
      this.logger.warn(
        `SMS delivery unavailable for admin ${maskPhone(phone)} — recovery code path open`,
      );
      return {
        challengeId: active.id,
        cooldownSec: 0,
        expiresSec: Math.max(0, Math.ceil((active.expiresAt.getTime() - Date.now()) / 1000)),
        maskedPhone: maskPhoneDisplay(phone),
        channel,
        codeLength: this.otpLength(),
      };
    }
  }

  /** MSG91 WhatsApp template configured? (sender number + template name) */
  private whatsappTemplateConfigured(): boolean {
    const number = (this.config.get<string>('msg91.whatsappNumber') ?? '').trim();
    const template = (this.config.get<string>('msg91.whatsappTemplate') ?? '').trim();
    return number.length > 0 && template.length > 0;
  }

  /** +918489357811 / 8489357811 → 918489357811 (MSG91 identifier form). */
  private widgetIdentifier(phone: string): string {
    return `91${phone.replace(/\D/g, '').slice(-10)}`;
  }

  /**
   * WhatsApp OTP through the MSG91 widget (no template needed). The code itself
   * is generated and checked by MSG91, so nothing secret is stored here — the
   * challenge only remembers the widget reqId used for verification.
   */
  private async requestWidgetOtp(phone: string) {
    const now = Date.now();
    const active = await this.otp.store.findActiveByPhone(phone, 'LOGIN');
    const cooldownUntil = active?.cooldownUntil ? active.cooldownUntil.getTime() : 0;
    if (cooldownUntil > now) {
      const remaining = Math.ceil((cooldownUntil - now) / 1000);
      throw new ApiError('OTP_COOLDOWN', `Wait ${remaining}s before requesting another code`);
    }
    const reqId = await this.widgetOtp.sendOtp(this.widgetIdentifier(phone));
    const ttlMs = 15 * 60 * 1000; // widget expiry (dashboard: 15 min)
    const row = await this.otp.store.create({
      id: `otp_wa_${randomBytes(9).toString('hex')}`,
      phone,
      purpose: 'LOGIN',
      codeHash: `wa:${reqId}`,
      maxAttempts: 5,
      expiresAt: new Date(now + ttlMs),
      cooldownUntil: new Date(now + 10_000), // widget retryTime = 10 s
    });
    return {
      challengeId: row.id,
      cooldownSec: 10,
      expiresSec: Math.round(ttlMs / 1000),
      maskedPhone: maskPhoneDisplay(phone),
      channel: 'whatsapp' as const,
      codeLength: 4, // widget otpLength
    };
  }

  /** Verify an MSG91-widget WhatsApp code, then mint the normal session. */
  private async verifyWidgetOtp(challenge: OtpChallengeRow, code: string, meta: RequestMeta) {
    if (challenge.consumedAt) throw new ApiError('OTP_INVALID', 'Code already used');
    if (challenge.expiresAt.getTime() < Date.now()) throw new ApiError('OTP_EXPIRED', 'Code expired');
    if (challenge.attempts >= challenge.maxAttempts) {
      throw new ApiError('OTP_MAX_ATTEMPTS', 'Too many attempts');
    }
    let accessToken: string;
    try {
      accessToken = await this.widgetOtp.verifyOtp(
        this.widgetIdentifier(challenge.phone),
        code.trim(),
        challenge.codeHash.slice(3),
      );
    } catch (error) {
      await this.otp.store
        .update(challenge.id, { attempts: challenge.attempts + 1 })
        .catch(() => undefined);
      throw error;
    }
    await this.otp.store.update(challenge.id, { consumedAt: new Date() }).catch(() => undefined);
    return this.verifyMsg91(accessToken, meta);
  }

  async verifyOtp(challengeId: string, code: string, meta: RequestMeta) {
    // Brute-force wall: same sliding window as OTP request (§23), keyed per
    // IP + phone so a device behind NAT cannot hammer another phone's
    // challenge. Checked BEFORE the attempt consumes anything.
    const challenge = await this.otp.store.findById(challengeId);
    this.checkRate(`${meta.ip ?? 'unknown'}|${challenge?.phone ?? challengeId}`);

    // Break-glass login for an admin number: the recovery code replaces the SMS
    // code. Audited, one-shot (challenge consumed) and impossible unless
    // ADMIN_RECOVERY_CODE is set.
    if (challenge && this.isAdminPhone(challenge.phone) && this.matchesRecoveryCode(code)) {
      await this.otp.store.update(challengeId, { consumedAt: new Date() }).catch(() => undefined);
      await this.prisma.auditLog
        .create({
          data: {
            actorRole: 'ADMIN',
            action: 'ADMIN_RECOVERY_LOGIN',
            entityType: 'ACCOUNT',
            entityPublicId: challenge.phone,
          },
        })
        .catch(() => undefined);
      this.logger.warn(`Admin recovery login used for ${maskPhone(challenge.phone)}`);
      return this.completeLogin(challenge.phone, meta);
    }

    // WhatsApp-via-widget challenges: the code lives at MSG91, not here.
    if (challenge && challenge.codeHash.startsWith('wa:')) {
      return this.verifyWidgetOtp(challenge, code, meta);
    }

    const { phone } = await this.otp.verify(challengeId, code);
    return this.completeLogin(phone, meta);
  }

  /**
   * MSG91 widget login: the mobile app verified the OTP with the MSG91 widget
   * SDK and handed us the widget ACCESS TOKEN. We validate it directly with
   * MSG91 (server Authkey) before trusting the identifier — a client-side
   * success flag is never sufficient. Only after MSG91 confirms do we resolve
   * the account and mint WorkBridge tokens (same rules as OTP verify).
   */
  async verifyMsg91(accessToken: string, meta: RequestMeta) {
    // Abuse protection: same in-memory sliding window as OTP verify (§23).
    this.checkRate(`${meta.ip ?? 'unknown'}|msg91`, 10);
    const { identifier } = await this.msg91.verifyAccessToken(accessToken);
    const phone = normalizeMsg91Phone(identifier);
    if (!phone) {
      // Non-Indian / unusable identifier: reject rather than create a bogus
      // account. WorkBridge is India-mobile-first (phoneSchema: +91[6-9]…).
      throw new ApiError('MSG91_VERIFY_FAILED', 'Verified number is not a supported Indian mobile');
    }
    return this.completeLogin(phone, meta);
  }

  /**
   * Shared post-verification login (used by both the simulated OTP verify and
   * the MSG91 widget verify): find-or-create the account, enforce status, audit,
   * then mint the rotating session + access JWT. Behaviour is byte-for-byte the
   * same regardless of which OTP channel proved the phone number.
   */
  private async completeLogin(phone: string, meta: RequestMeta) {
    let account = await this.prisma.account.findUnique({ where: { phone } });
    let isNewAccount = false;

    // Admin bootstrap (#4 CONFIRMED): phones on ADMIN_PHONES get role admin
    // server-side at every login — no separate password system (§15).
    const adminPhones = this.config.get<string[]>('admin.phones') ?? [];
    const isAdminPhone = adminPhones.includes(phone);

    if (!account) {
      account = await this.prisma.account.create({
        data: {
          phone,
          phoneVerifiedAt: new Date(),
          lastLoginAt: new Date(),
          ...(isAdminPhone ? { role: 'admin' as const } : {}),
        },
      });
      isNewAccount = true;
      // H1 DoD: welcome (in-app) on registration
      await this.prisma.notification.create({
        data: {
          recipientAccountId: account.id,
          eventKey: 'ACCOUNT_WELCOME',
          titleKey: 'event.account_welcome',
          contextType: 'ACCOUNT',
          contextPublicId: account.publicId,
        },
      });
    } else {
      this.assertLoginAllowed(account.status);
      const grant = isAdminPhone && account.role !== 'admin' ? { role: 'admin' as const } : {};
      await this.prisma.account.update({
        where: { id: account.id },
        data: { lastLoginAt: new Date(), phoneVerifiedAt: account.phoneVerifiedAt ?? new Date(), ...grant },
      });
      account = { ...account, lastLoginAt: new Date(), ...grant };
    }

    // Venue managers: an invite is only a phone number. The first login on that
    // number binds the account to its invites and gives it the employer role —
    // a manager is an employer account with no organisation, scoped by
    // job_manager. Nothing a user types can grant this; the invite must exist.
    if (account.role == null) {
      const tail = (phone ?? '').replace(/\D/g, '').slice(-10);
      const invite = await this.prisma.jobManager.findFirst({
        where: { phone: tail, revokedAt: null },
        select: { id: true },
      });
      if (invite) {
        await this.prisma.jobManager.updateMany({
          where: { phone: tail, accountId: null },
          data: { accountId: account.id },
        });
        await this.prisma.account.update({
          where: { id: account.id },
          data: { role: 'employer', status: 'ACTIVE' },
        });
        account = { ...account, role: 'employer', status: 'ACTIVE' as typeof account.status };
      }
    }

    await this.prisma.auditLog.create({
      data: {
        actorAccountId: account.id,
        actorRole: account.role,
        action: isNewAccount ? 'ACCOUNT_REGISTERED' : 'ACCOUNT_LOGIN',
        entityType: 'ACCOUNT',
        entityPublicId: account.publicId,
        requestId: meta.requestId ?? null,
        ipHash: meta.ip ? sha256Hex(meta.ip) : null,
      },
    });

    const { refreshToken, session } = await this.tokens.issueSession({
      accountId: account.id.toString(),
      userAgent: meta.userAgent,
      ip: meta.ip,
    });
    const accessToken = await this.tokens.signAccessToken({
      accountId: account.id.toString(),
      publicId: account.publicId,
      role: (account.role as AccountSummary['role']) ?? null,
      sessionId: session.id,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer' as const,
      expiresInSec: this.config.get<number>('auth.accessTtlSec') ?? 900,
      account: await this.summary(account.id, isNewAccount),
    };
  }

  async refresh(refreshToken: string, meta: RequestMeta) {
    // Refresh hammering (token-guessing / replay spam): 30/min per IP, same
    // in-memory sliding window as the OTP limits.
    this.checkRate(`${meta.ip ?? 'unknown'}|refresh`, 30);
    const rotated = await this.tokens.rotateRefresh(refreshToken, meta);
    const session = rotated.session;
    const account = await this.prisma.account.findUnique({
      where: { id: BigInt(session.accountId ?? '0') },
    });
    if (!account) throw new ApiError('TOKEN_INVALID', 'Session account missing');
    this.assertLoginAllowed(account.status);

    const accessToken = await this.tokens.signAccessToken({
      accountId: account.id.toString(),
      publicId: account.publicId,
      role: (account.role as AccountSummary['role']) ?? null,
      sessionId: session.id,
    });
    return {
      accessToken,
      refreshToken: rotated.refreshToken, // NEW token — the old one is now dead
      tokenType: 'Bearer' as const,
      expiresInSec: this.config.get<number>('auth.accessTtlSec') ?? 900,
      rotated: true as const,
    };
  }

  async logout(
    input: { refreshToken?: string; allDevices?: boolean },
    auth: { accountId: string; sessionId: string },
  ) {
    if (input.allDevices) {
      await this.tokens.revokeAllSessions(auth.accountId);
    } else if (input.refreshToken) {
      await this.tokens.revokeByRefreshToken(input.refreshToken);
    } else {
      await this.tokens.revokeSession(auth.sessionId);
    }
    return { ok: true };
  }

  async listSessions(accountId: string, currentSessionId: string): Promise<SessionDto[]> {
    const rows = await this.prisma.session.findMany({
      where: { accountId: BigInt(accountId), revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { issuedAt: 'desc' },
    });
    return rows.map((row) => ({
      publicId: row.publicId,
      userAgent: row.userAgent,
      issuedAt: row.issuedAt.toISOString(),
      lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
      current: row.publicId === currentSessionId,
    }));
  }

  async revokeSession(accountId: string, sessionPublicId: string) {
    const row = await this.prisma.session.findUnique({ where: { publicId: sessionPublicId } });
    if (!row || row.accountId.toString() !== accountId) {
      throw new ApiError('NOT_FOUND', 'Session not found');
    }
    await this.tokens.revokeSession(sessionPublicId);
    return { ok: true };
  }

  private assertLoginAllowed(status: string): void {
    if (status === 'SUSPENDED') throw new ApiError('ACCOUNT_SUSPENDED', 'Account suspended — contact support');
    if (status === 'CLOSED') throw new ApiError('ACCOUNT_CLOSED', 'Account closed');
  }

  /** AccountSummary per contracts — shared by verify/refresh responses. */
  async summary(accountId: bigint, isNewAccount = false): Promise<AccountSummary> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: {
        workerProfile: { include: { skills: true, availability: true } },
        employerProfile: true,
      },
    });
    if (!account) throw new ApiError('NOT_FOUND', 'Account not found');

    const kyc = await this.prisma.kycSubmission.findFirst({
      where: { accountId: account.id },
      orderBy: { createdAt: 'desc' },
      select: { status: true },
    });

    let profileCompletePct = 0;
    if (account.workerProfile) {
      profileCompletePct = account.workerProfile.profileCompletePct;
    } else if (account.employerProfile) {
      // The employer score only reaches 100 once MSME and KYC are verified, so
      // both checks have to be read here rather than scored off typed fields.
      const msme = await this.prisma.employerVerification.findFirst({
        where: { employerProfileId: account.employerProfile.id, kind: 'MSME' },
        select: { status: true },
      });
      profileCompletePct = computeEmployerCompletePct({
        ...account.employerProfile,
        kycStatus: kyc?.status ?? null,
        msmeStatus: msme?.status ?? null,
      });
    }

    return {
      publicId: account.publicId,
      role: (account.role as AccountSummary['role']) ?? null,
      status: account.status as AccountSummary['status'],
      phoneMasked: maskPhone(account.phone),
      isNewAccount,
      profileCompletePct,
      kycStatus: (kyc?.status ?? 'NONE') as AccountSummary['kycStatus'],
    };
  }

  /**
   * Sliding-window in-memory limit (§23) — reused by OTP request (10/min per
   * IP), OTP verify (10/min per IP+phone) and refresh (30/min per IP).
   */
  private checkRate(ip: string, max = 10, windowMs = 60_000): void {
    const now = Date.now();
    const recent = (this.rateBuckets.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      throw new ApiError('RATE_LIMITED', 'Too many requests from this device — try again in a minute');
    }
    recent.push(now);
    this.rateBuckets.set(ip, recent);
  }
}

/**
 * Normalize the MSG91-verified identifier to WorkBridge's E.164 form.
 * MSG91 returns the mobile as digits with country code and no "+" (e.g.
 * "919876543210"). WorkBridge is Indian-mobile-first, so only a valid
 * +91[6-9]XXXXXXXXX number is accepted; anything else returns null and the
 * caller rejects the login. Emails are not part of the phone-first flow.
 */
export function normalizeMsg91Phone(identifier: string): string | null {
  if (identifier.includes('@')) return null;
  const digits = identifier.replace(/\D/g, '');
  const phone = digits.length === 10 ? `+91${digits}` : `+${digits}`;
  return /^\+91[6-9]\d{9}$/.test(phone) ? phone : null;
}
