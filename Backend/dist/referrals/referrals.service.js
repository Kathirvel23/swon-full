var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ReferralsService_1;
import { Injectable, Logger } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LEN = 6;
let ReferralsService = ReferralsService_1 = class ReferralsService {
    prisma;
    log = new Logger(ReferralsService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    numo(key, fallback) {
        const raw = process.env[key];
        if (raw === undefined || raw === '')
            return fallback;
        const n = Number(raw);
        return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : fallback;
    }
    signupPaise() {
        return this.numo('REFERRAL_SIGNUP_PAISE', 2_000);
    }
    gigPaise() {
        return this.numo('REFERRAL_GIG_PAISE', 10_000);
    }
    capPaise() {
        return this.numo('REFERRAL_MONTHLY_CAP_PAISE', 200_000);
    }
    claimDays() {
        return this.numo('REFERRAL_CLAIM_DAYS', 14);
    }
    monthStart(now = new Date()) {
        return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    }
    isUniqueViolation(e) {
        return typeof e === 'object' && e !== null && e.code === 'P2002';
    }
    async ensureCode(accountId) {
        const acc = await this.prisma.account.findUniqueOrThrow({
            where: { id: accountId },
            select: { referralCode: true },
        });
        if (acc.referralCode)
            return acc.referralCode;
        for (let attempt = 0; attempt < 6; attempt += 1) {
            const code = Array.from({ length: CODE_LEN }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
            try {
                await this.prisma.account.update({ where: { id: accountId }, data: { referralCode: code } });
                return code;
            }
            catch (e) {
                if (this.isUniqueViolation(e))
                    continue;
                throw e;
            }
        }
        throw new ApiError('STATE_INVALID', 'Could not allocate a referral code — please try again');
    }
    async me(accountId) {
        const code = await this.ensureCode(accountId);
        const monthStart = this.monthStart();
        const [invited, pendingAgg, earnedAgg, monthAgg, recent] = await Promise.all([
            this.prisma.account.count({ where: { referredByAccountId: accountId } }),
            this.prisma.referralReward.aggregate({
                where: { referrerAccountId: accountId, status: 'PENDING' },
                _sum: { amountPaise: true },
                _count: true,
            }),
            this.prisma.referralReward.aggregate({
                where: { referrerAccountId: accountId, status: { in: ['EARNED', 'PAID'] } },
                _sum: { amountPaise: true },
            }),
            this.prisma.referralReward.aggregate({
                where: {
                    referrerAccountId: accountId,
                    status: { in: ['EARNED', 'PAID'] },
                    approvedAt: { gte: monthStart },
                },
                _sum: { amountPaise: true },
            }),
            this.prisma.referralReward.findMany({
                where: { referrerAccountId: accountId },
                orderBy: { createdAt: 'desc' },
                take: 10,
                select: {
                    publicId: true,
                    kind: true,
                    status: true,
                    amountPaise: true,
                    createdAt: true,
                    approvedAt: true,
                    referee: { select: { phone: true } },
                },
            }),
        ]);
        const earnedThisMonth = monthAgg._sum.amountPaise ?? 0;
        const cap = this.capPaise();
        return {
            code,
            shareUrl: `https://swon.in/r/${code}`,
            invited,
            pendingPaise: pendingAgg._sum.amountPaise ?? 0,
            pendingCount: pendingAgg._count,
            earnedPaise: earnedAgg._sum.amountPaise ?? 0,
            capPaise: cap,
            capRemainingPaise: Math.max(0, cap - earnedThisMonth),
            rules: {
                signupPaise: this.signupPaise(),
                gigPaise: this.gigPaise(),
                claimDays: this.claimDays(),
            },
            rewards: recent.map((r) => ({
                kind: r.kind,
                status: r.status,
                amountPaise: r.amountPaise,
                createdAt: r.createdAt.toISOString(),
                approvedAt: r.approvedAt?.toISOString() ?? null,
                invitedPhone: r.referee?.phone ? maskPhone(r.referee.phone) : null,
            })),
        };
    }
    async claim(accountId, rawCode) {
        const code = String(rawCode ?? '').trim().toUpperCase();
        if (code.length < 4)
            throw new ApiError('VALIDATION_FAILED', 'Enter the referral code you were given');
        const referrer = await this.prisma.account.findUnique({
            where: { referralCode: code },
            select: { id: true, role: true, status: true },
        });
        if (!referrer)
            throw new ApiError('NOT_FOUND', 'That referral code does not exist');
        if (referrer.id === accountId)
            throw new ApiError('VALIDATION_FAILED', 'You cannot use your own code');
        if (referrer.status !== 'ACTIVE') {
            throw new ApiError('STATE_INVALID', 'That referral code is no longer active');
        }
        const me = await this.prisma.account.findUniqueOrThrow({
            where: { id: accountId },
            select: { referredByAccountId: true, createdAt: true },
        });
        if (me.referredByAccountId) {
            throw new ApiError('STATE_INVALID', 'A referral code is already linked to this account');
        }
        const ageDays = (Date.now() - me.createdAt.getTime()) / 86_400_000;
        if (ageDays > this.claimDays()) {
            throw new ApiError('STATE_INVALID', `Referral codes must be claimed within ${this.claimDays()} days of signing up`);
        }
        const amountPaise = this.signupPaise();
        await this.prisma.$transaction(async (tx) => {
            await tx.account.update({
                where: { id: accountId },
                data: { referredByAccountId: referrer.id },
            });
            await tx.referralReward.create({
                data: {
                    referrerAccountId: referrer.id,
                    refereeAccountId: accountId,
                    kind: 'SIGNUP',
                    status: 'PENDING',
                    amountPaise,
                },
            });
        });
        this.log.log(`referral claimed: referrer=${referrer.id} referee=${accountId}`);
        return { linked: true, rewardPaise: amountPaise, status: 'PENDING' };
    }
    async onShiftApproved(refereeAccountId) {
        const referee = await this.prisma.account.findUnique({
            where: { id: refereeAccountId },
            select: { referredByAccountId: true },
        });
        const referrerId = referee?.referredByAccountId;
        if (!referrerId)
            return { granted: 0, amountPaise: 0 };
        const already = await this.prisma.referralReward.findFirst({
            where: { refereeAccountId, kind: 'FIRST_GIG' },
            select: { id: true },
        });
        if (already)
            return { granted: 0, amountPaise: 0 };
        const monthAgg = await this.prisma.referralReward.aggregate({
            where: {
                referrerAccountId: referrerId,
                status: { in: ['EARNED', 'PAID'] },
                approvedAt: { gte: this.monthStart() },
            },
            _sum: { amountPaise: true },
        });
        const used = monthAgg._sum.amountPaise ?? 0;
        const headroom = Math.max(0, this.capPaise() - used);
        if (headroom === 0) {
            await this.prisma.referralReward
                .create({
                data: {
                    referrerAccountId: referrerId,
                    refereeAccountId,
                    kind: 'FIRST_GIG',
                    status: 'REJECTED',
                    amountPaise: 0,
                },
            })
                .catch(() => undefined);
            return { granted: 0, amountPaise: 0 };
        }
        const gig = Math.min(this.gigPaise(), headroom);
        const now = new Date();
        const granted = await this.prisma.$transaction(async (tx) => {
            const signup = await tx.referralReward.findFirst({
                where: { refereeAccountId, kind: 'SIGNUP', status: 'PENDING' },
                select: { id: true, amountPaise: true },
            });
            let total = gig;
            if (signup) {
                const bonus = Math.min(signup.amountPaise, Math.max(0, headroom - gig));
                await tx.referralReward.update({
                    where: { id: signup.id },
                    data: { status: 'EARNED', amountPaise: bonus, approvedAt: now },
                });
                total += bonus;
            }
            await tx.referralReward.create({
                data: {
                    referrerAccountId: referrerId,
                    refereeAccountId,
                    kind: 'FIRST_GIG',
                    status: 'EARNED',
                    amountPaise: gig,
                    approvedAt: now,
                },
            });
            return total;
        });
        this.log.log(`referral earned: referrer=${referrerId} referee=${refereeAccountId} paise=${granted}`);
        return { granted: 2, amountPaise: granted };
    }
};
ReferralsService = ReferralsService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ReferralsService);
export { ReferralsService };
function maskPhone(phone) {
    const digits = phone.replace(/\D/g, '');
    const last10 = digits.slice(-10);
    if (last10.length < 10)
        return '••••';
    return `${last10.slice(0, 2)}••••${last10.slice(-4)}`;
}
//# sourceMappingURL=referrals.service.js.map