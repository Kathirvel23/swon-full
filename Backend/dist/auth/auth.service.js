var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError } from '../common/api-error.js';
import { maskPhone, maskPhoneDisplay, sha256Hex } from '../common/crypto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { computeEmployerCompletePct } from '../profiles/completeness.js';
import { OtpService } from './otp.service.js';
import { MSG91_VERIFIER, MSG91_WIDGET_OTP, } from './msg91.service.js';
import { SMS_PORT } from './sms.service.js';
import { TokenService } from './token.service.js';
let AuthService = class AuthService {
    prisma;
    otp;
    tokens;
    sms;
    msg91;
    widgetOtp;
    config;
    logger = new Logger('AUTH');
    rateBuckets = new Map();
    constructor(prisma, otp, tokens, sms, msg91, widgetOtp, config) {
        this.prisma = prisma;
        this.otp = otp;
        this.tokens = tokens;
        this.sms = sms;
        this.msg91 = msg91;
        this.widgetOtp = widgetOtp;
        this.config = config;
    }
    otpLength() {
        const n = this.config.get('otp.length');
        return typeof n === 'number' && n >= 4 && n <= 8 ? n : 6;
    }
    isAdminPhone(phone) {
        return (this.config.get('admin.phones') ?? []).includes(phone);
    }
    recoveryCode() {
        const code = (this.config.get('admin.recoveryCode') ?? '').trim();
        return code.length >= 16 ? code : '';
    }
    matchesRecoveryCode(code) {
        const expected = this.recoveryCode();
        if (!expected)
            return false;
        const a = createHash('sha256').update(code).digest();
        const b = createHash('sha256').update(expected).digest();
        return timingSafeEqual(a, b);
    }
    async consoleLogin(secret, meta) {
        const expected = (this.config.get('admin.consoleSecret') ?? '').trim();
        const provided = (secret ?? '').trim();
        if (expected.length < 16 || provided.length === 0) {
            throw new ApiError('UNAUTHENTICATED', 'Console password sign-in is not enabled on this server');
        }
        const a = createHash('sha256').update(provided).digest();
        const b = createHash('sha256').update(expected).digest();
        if (!timingSafeEqual(a, b)) {
            throw new ApiError('UNAUTHENTICATED', 'Console sign-in is not allowed from this entry point');
        }
        const phone = (this.config.get('admin.phones') ?? [])[0];
        if (!phone)
            throw new ApiError('SERVICE_UNAVAILABLE', 'No admin phone is configured');
        this.logger.warn(`Console password sign-in for ${maskPhone(phone)}`);
        return this.completeLogin(phone, meta);
    }
    async adminLogin(username, password, meta) {
        this.checkRate(`${meta.ip ?? 'unknown'}|adminlogin`, 10);
        const expectedUser = (this.config.get('admin.loginUser') ?? '').trim();
        const expectedPass = (this.config.get('admin.loginPassword') ?? '').trim();
        if (expectedUser.length === 0 || expectedPass.length < 8) {
            throw new ApiError('SERVICE_UNAVAILABLE', 'Admin password sign-in is not configured on this server');
        }
        const userOk = this.safeEqualText(username.trim().toLowerCase(), expectedUser.toLowerCase());
        const passOk = this.safeEqualText(password, expectedPass);
        if (!userOk || !passOk) {
            this.logger.warn(`Admin password login failed from ${meta.ip ?? 'unknown'}`);
            throw new ApiError('UNAUTHENTICATED', 'Wrong username or password');
        }
        const phone = (this.config.get('admin.phones') ?? [])[0];
        if (!phone)
            throw new ApiError('SERVICE_UNAVAILABLE', 'No admin phone is configured');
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
    safeEqualText(a, b) {
        const ha = createHash('sha256').update(a).digest();
        const hb = createHash('sha256').update(b).digest();
        return timingSafeEqual(ha, hb);
    }
    async requestOtp(phone, meta, channel = 'sms') {
        this.checkRate(meta.ip ?? 'unknown');
        if (channel === 'whatsapp' && !this.whatsappTemplateConfigured() && this.widgetOtp.configured) {
            return this.requestWidgetOtp(phone);
        }
        try {
            const out = await this.otp.request(phone, (code) => this.sms.sendOtp(phone, code, channel));
            return { ...out, maskedPhone: maskPhoneDisplay(phone), channel, codeLength: this.otpLength() };
        }
        catch (error) {
            if (!this.isAdminPhone(phone) || !this.recoveryCode())
                throw error;
            const active = await this.otp.store.findActiveByPhone(phone, 'LOGIN');
            if (!active)
                throw error;
            this.logger.warn(`SMS delivery unavailable for admin ${maskPhone(phone)} — recovery code path open`);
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
    whatsappTemplateConfigured() {
        const number = (this.config.get('msg91.whatsappNumber') ?? '').trim();
        const template = (this.config.get('msg91.whatsappTemplate') ?? '').trim();
        return number.length > 0 && template.length > 0;
    }
    widgetIdentifier(phone) {
        return `91${phone.replace(/\D/g, '').slice(-10)}`;
    }
    async requestWidgetOtp(phone) {
        const now = Date.now();
        const active = await this.otp.store.findActiveByPhone(phone, 'LOGIN');
        const cooldownUntil = active?.cooldownUntil ? active.cooldownUntil.getTime() : 0;
        if (cooldownUntil > now) {
            const remaining = Math.ceil((cooldownUntil - now) / 1000);
            throw new ApiError('OTP_COOLDOWN', `Wait ${remaining}s before requesting another code`);
        }
        const reqId = await this.widgetOtp.sendOtp(this.widgetIdentifier(phone));
        const ttlMs = 15 * 60 * 1000;
        const row = await this.otp.store.create({
            id: `otp_wa_${randomBytes(9).toString('hex')}`,
            phone,
            purpose: 'LOGIN',
            codeHash: `wa:${reqId}`,
            maxAttempts: 5,
            expiresAt: new Date(now + ttlMs),
            cooldownUntil: new Date(now + 10_000),
        });
        return {
            challengeId: row.id,
            cooldownSec: 10,
            expiresSec: Math.round(ttlMs / 1000),
            maskedPhone: maskPhoneDisplay(phone),
            channel: 'whatsapp',
            codeLength: 4,
        };
    }
    async verifyWidgetOtp(challenge, code, meta) {
        if (challenge.consumedAt)
            throw new ApiError('OTP_INVALID', 'Code already used');
        if (challenge.expiresAt.getTime() < Date.now())
            throw new ApiError('OTP_EXPIRED', 'Code expired');
        if (challenge.attempts >= challenge.maxAttempts) {
            throw new ApiError('OTP_MAX_ATTEMPTS', 'Too many attempts');
        }
        let accessToken;
        try {
            accessToken = await this.widgetOtp.verifyOtp(this.widgetIdentifier(challenge.phone), code.trim(), challenge.codeHash.slice(3));
        }
        catch (error) {
            await this.otp.store
                .update(challenge.id, { attempts: challenge.attempts + 1 })
                .catch(() => undefined);
            throw error;
        }
        await this.otp.store.update(challenge.id, { consumedAt: new Date() }).catch(() => undefined);
        return this.verifyMsg91(accessToken, meta);
    }
    async verifyOtp(challengeId, code, meta) {
        const challenge = await this.otp.store.findById(challengeId);
        this.checkRate(`${meta.ip ?? 'unknown'}|${challenge?.phone ?? challengeId}`);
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
        if (challenge && challenge.codeHash.startsWith('wa:')) {
            return this.verifyWidgetOtp(challenge, code, meta);
        }
        const { phone } = await this.otp.verify(challengeId, code);
        return this.completeLogin(phone, meta);
    }
    async verifyMsg91(accessToken, meta) {
        this.checkRate(`${meta.ip ?? 'unknown'}|msg91`, 10);
        const { identifier } = await this.msg91.verifyAccessToken(accessToken);
        const phone = normalizeMsg91Phone(identifier);
        if (!phone) {
            throw new ApiError('MSG91_VERIFY_FAILED', 'Verified number is not a supported Indian mobile');
        }
        return this.completeLogin(phone, meta);
    }
    async completeLogin(phone, meta) {
        let account = await this.prisma.account.findUnique({ where: { phone } });
        let isNewAccount = false;
        const adminPhones = this.config.get('admin.phones') ?? [];
        const isAdminPhone = adminPhones.includes(phone);
        if (!account) {
            account = await this.prisma.account.create({
                data: {
                    phone,
                    phoneVerifiedAt: new Date(),
                    lastLoginAt: new Date(),
                    ...(isAdminPhone ? { role: 'admin' } : {}),
                },
            });
            isNewAccount = true;
            await this.prisma.notification.create({
                data: {
                    recipientAccountId: account.id,
                    eventKey: 'ACCOUNT_WELCOME',
                    titleKey: 'event.account_welcome',
                    contextType: 'ACCOUNT',
                    contextPublicId: account.publicId,
                },
            });
        }
        else {
            this.assertLoginAllowed(account.status);
            const grant = isAdminPhone && account.role !== 'admin' ? { role: 'admin' } : {};
            await this.prisma.account.update({
                where: { id: account.id },
                data: { lastLoginAt: new Date(), phoneVerifiedAt: account.phoneVerifiedAt ?? new Date(), ...grant },
            });
            account = { ...account, lastLoginAt: new Date(), ...grant };
        }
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
                account = { ...account, role: 'employer', status: 'ACTIVE' };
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
            role: account.role ?? null,
            sessionId: session.id,
        });
        return {
            accessToken,
            refreshToken,
            tokenType: 'Bearer',
            expiresInSec: this.config.get('auth.accessTtlSec') ?? 900,
            account: await this.summary(account.id, isNewAccount),
        };
    }
    async refresh(refreshToken, meta) {
        this.checkRate(`${meta.ip ?? 'unknown'}|refresh`, 30);
        const rotated = await this.tokens.rotateRefresh(refreshToken, meta);
        const session = rotated.session;
        const account = await this.prisma.account.findUnique({
            where: { id: BigInt(session.accountId ?? '0') },
        });
        if (!account)
            throw new ApiError('TOKEN_INVALID', 'Session account missing');
        this.assertLoginAllowed(account.status);
        const accessToken = await this.tokens.signAccessToken({
            accountId: account.id.toString(),
            publicId: account.publicId,
            role: account.role ?? null,
            sessionId: session.id,
        });
        return {
            accessToken,
            refreshToken: rotated.refreshToken,
            tokenType: 'Bearer',
            expiresInSec: this.config.get('auth.accessTtlSec') ?? 900,
            rotated: true,
        };
    }
    async logout(input, auth) {
        if (input.allDevices) {
            await this.tokens.revokeAllSessions(auth.accountId);
        }
        else if (input.refreshToken) {
            await this.tokens.revokeByRefreshToken(input.refreshToken);
        }
        else {
            await this.tokens.revokeSession(auth.sessionId);
        }
        return { ok: true };
    }
    async listSessions(accountId, currentSessionId) {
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
    async revokeSession(accountId, sessionPublicId) {
        const row = await this.prisma.session.findUnique({ where: { publicId: sessionPublicId } });
        if (!row || row.accountId.toString() !== accountId) {
            throw new ApiError('NOT_FOUND', 'Session not found');
        }
        await this.tokens.revokeSession(sessionPublicId);
        return { ok: true };
    }
    assertLoginAllowed(status) {
        if (status === 'SUSPENDED')
            throw new ApiError('ACCOUNT_SUSPENDED', 'Account suspended — contact support');
        if (status === 'CLOSED')
            throw new ApiError('ACCOUNT_CLOSED', 'Account closed');
    }
    async summary(accountId, isNewAccount = false) {
        const account = await this.prisma.account.findUnique({
            where: { id: accountId },
            include: {
                workerProfile: { include: { skills: true, availability: true } },
                employerProfile: true,
            },
        });
        if (!account)
            throw new ApiError('NOT_FOUND', 'Account not found');
        const kyc = await this.prisma.kycSubmission.findFirst({
            where: { accountId: account.id },
            orderBy: { createdAt: 'desc' },
            select: { status: true },
        });
        let profileCompletePct = 0;
        if (account.workerProfile) {
            profileCompletePct = account.workerProfile.profileCompletePct;
        }
        else if (account.employerProfile) {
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
            role: account.role ?? null,
            status: account.status,
            phoneMasked: maskPhone(account.phone),
            isNewAccount,
            profileCompletePct,
            kycStatus: (kyc?.status ?? 'NONE'),
        };
    }
    checkRate(ip, max = 10, windowMs = 60_000) {
        const now = Date.now();
        const recent = (this.rateBuckets.get(ip) ?? []).filter((t) => now - t < windowMs);
        if (recent.length >= max) {
            throw new ApiError('RATE_LIMITED', 'Too many requests from this device — try again in a minute');
        }
        recent.push(now);
        this.rateBuckets.set(ip, recent);
    }
};
AuthService = __decorate([
    Injectable(),
    __param(3, Inject(SMS_PORT)),
    __param(4, Inject(MSG91_VERIFIER)),
    __param(5, Inject(MSG91_WIDGET_OTP)),
    __metadata("design:paramtypes", [PrismaService,
        OtpService,
        TokenService, Object, Object, Object, ConfigService])
], AuthService);
export { AuthService };
export function normalizeMsg91Phone(identifier) {
    if (identifier.includes('@'))
        return null;
    const digits = identifier.replace(/\D/g, '');
    const phone = digits.length === 10 ? `+91${digits}` : `+${digits}`;
    return /^\+91[6-9]\d{9}$/.test(phone) ? phone : null;
}
//# sourceMappingURL=auth.service.js.map