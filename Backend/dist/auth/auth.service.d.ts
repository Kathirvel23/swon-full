import { ConfigService } from '@nestjs/config';
import type { AccountSummary, SessionDto } from '@workbridge/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { OtpService } from './otp.service.js';
import { type Msg91VerifierPort } from './msg91.service.js';
import { type SmsChannel, type SmsPort } from './sms.service.js';
import { TokenService } from './token.service.js';
export interface RequestMeta {
    ip?: string | null;
    userAgent?: string | null;
    requestId?: string | null;
}
export declare class AuthService {
    private readonly prisma;
    private readonly otp;
    private readonly tokens;
    private readonly sms;
    private readonly msg91;
    private readonly config;
    private readonly logger;
    private readonly rateBuckets;
    constructor(prisma: PrismaService, otp: OtpService, tokens: TokenService, sms: SmsPort, msg91: Msg91VerifierPort, config: ConfigService);
    private otpLength;
    private isAdminPhone;
    private recoveryCode;
    private matchesRecoveryCode;
    consoleLogin(secret: string | null, meta: RequestMeta): Promise<{
        accessToken: string;
        refreshToken: string;
        tokenType: "Bearer";
        expiresInSec: number;
        account: {
            publicId: string;
            role: "worker" | "employer" | "admin" | null;
            status: "ACTIVE" | "PENDING_VERIFICATION" | "SUSPENDED" | "CLOSED";
            phoneMasked: string;
            isNewAccount: boolean;
            profileCompletePct: number;
            kycStatus: "VERIFIED" | "DRAFT" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "NONE";
        };
    }>;
    requestOtp(phone: string, meta: RequestMeta, channel?: SmsChannel): Promise<{
        maskedPhone: string;
        channel: SmsChannel;
        codeLength: number;
        challengeId: string;
        cooldownSec: number;
        expiresSec: number;
        devCode?: string;
    }>;
    verifyOtp(challengeId: string, code: string, meta: RequestMeta): Promise<{
        accessToken: string;
        refreshToken: string;
        tokenType: "Bearer";
        expiresInSec: number;
        account: {
            publicId: string;
            role: "worker" | "employer" | "admin" | null;
            status: "ACTIVE" | "PENDING_VERIFICATION" | "SUSPENDED" | "CLOSED";
            phoneMasked: string;
            isNewAccount: boolean;
            profileCompletePct: number;
            kycStatus: "VERIFIED" | "DRAFT" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "NONE";
        };
    }>;
    verifyMsg91(accessToken: string, meta: RequestMeta): Promise<{
        accessToken: string;
        refreshToken: string;
        tokenType: "Bearer";
        expiresInSec: number;
        account: {
            publicId: string;
            role: "worker" | "employer" | "admin" | null;
            status: "ACTIVE" | "PENDING_VERIFICATION" | "SUSPENDED" | "CLOSED";
            phoneMasked: string;
            isNewAccount: boolean;
            profileCompletePct: number;
            kycStatus: "VERIFIED" | "DRAFT" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "NONE";
        };
    }>;
    private completeLogin;
    refresh(refreshToken: string, meta: RequestMeta): Promise<{
        accessToken: string;
        refreshToken: string;
        tokenType: "Bearer";
        expiresInSec: number;
        rotated: true;
    }>;
    logout(input: {
        refreshToken?: string;
        allDevices?: boolean;
    }, auth: {
        accountId: string;
        sessionId: string;
    }): Promise<{
        ok: boolean;
    }>;
    listSessions(accountId: string, currentSessionId: string): Promise<SessionDto[]>;
    revokeSession(accountId: string, sessionPublicId: string): Promise<{
        ok: boolean;
    }>;
    private assertLoginAllowed;
    summary(accountId: bigint, isNewAccount?: boolean): Promise<AccountSummary>;
    private checkRate;
}
export declare function normalizeMsg91Phone(identifier: string): string | null;
