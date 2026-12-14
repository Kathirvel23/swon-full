import { Injectable, Logger } from '@nestjs/common';
import { randomInt } from 'node:crypto';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Referral program v1 ("bring a worker").
 *
 * Money rules live in env so the owner can retune without a deploy:
 *   REFERRAL_SIGNUP_PAISE     ₹20  — paid when the invited worker finishes a first approved shift
 *   REFERRAL_GIG_PAISE        ₹100 — same moment, for the first shift itself
 *   REFERRAL_MONTHLY_CAP_PAISE ₹2000 — hard ceiling per referrer per calendar month
 *   REFERRAL_CLAIM_DAYS       14   — a code must be claimed soon after signup
 *
 * Design decision: the signup bonus is created PENDING at claim and only turns
 * EARNED when the referee completes a first approved shift. That single rule
 * removes the whole class of "install 50 fake accounts to farm ₹1000" abuse —
 * a reward requires proof that a real person actually worked.
 */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1 — readable over the phone
const CODE_LEN = 6;

type Row = {
  kind: string;
  status: string;
  amountPaise: number;
  createdAt: Date;
  approvedAt: Date | null;
  referee?: { phone: string } | null;
};

@Injectable()
export class ReferralsService {
  private readonly log = new Logger(ReferralsService.name);

  constructor(private readonly prisma: PrismaService) {}

  private numo(key: string, fallback: number): number {
    const raw = process.env[key];
    if (raw === undefined || raw === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : fallback;
  }

  signupPaise(): number {
    return this.numo('REFERRAL_SIGNUP_PAISE', 2_000);
  }
  gigPaise(): number {
    return this.numo('REFERRAL_GIG_PAISE', 10_000);
  }
  capPaise(): number {
    return this.numo('REFERRAL_MONTHLY_CAP_PAISE', 200_000);
  }
  claimDays(): number {
    return this.numo('REFERRAL_CLAIM_DAYS', 14);
  }

  private monthStart(now = new Date()): Date {
    return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  }

  private isUniqueViolation(e: unknown): boolean {
    return typeof e === 'object' && e !== null && (e as { code?: string }).code === 'P2002';
  }

  /** Lazy code allocation — every account gets a stable code the first time it asks. */
  async ensureCode(accountId: bigint): Promise<string> {
    const acc = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      select: { referralCode: true },
    });
    if (acc.referralCode) return acc.referralCode;

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const code = Array.from({ length: CODE_LEN }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
      try {
        await this.prisma.account.update({ where: { id: accountId }, data: { referralCode: code } });
        return code;
      } catch (e) {
        if (this.isUniqueViolation(e)) continue; // another account grabbed it — try again
        throw e;
      }
    }
    throw new ApiError('STATE_INVALID', 'Could not allocate a referral code — please try again');
  }

  /** The wallet-style summary the worker's "Invite & earn" card shows. */
  async me(accountId: bigint) {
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
      rewards: (recent as Row[]).map((r) => ({
        kind: r.kind,
        status: r.status,
        amountPaise: r.amountPaise,
        createdAt: r.createdAt.toISOString(),
        approvedAt: r.approvedAt?.toISOString() ?? null,
        invitedPhone: r.referee?.phone ? maskPhone(r.referee.phone) : null,
      })),
    };
  }

  /** Attach an inviter to this account (once, soon after signup). */
  async claim(accountId: bigint, rawCode: string) {
    const code = String(rawCode ?? '').trim().toUpperCase();
    if (code.length < 4) throw new ApiError('VALIDATION_FAILED', 'Enter the referral code you were given');

    const referrer = await this.prisma.account.findUnique({
      where: { referralCode: code },
      select: { id: true, role: true, status: true },
    });
    if (!referrer) throw new ApiError('NOT_FOUND', 'That referral code does not exist');
    if (referrer.id === accountId) throw new ApiError('VALIDATION_FAILED', 'You cannot use your own code');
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
      throw new ApiError(
        'STATE_INVALID',
        `Referral codes must be claimed within ${this.claimDays()} days of signing up`,
      );
    }

    const amountPaise = this.signupPaise();
    await this.prisma.$transaction(async (tx) => {
      await tx.account.update({
        where: { id: accountId },
        data: { referredByAccountId: referrer.id },
      });
      // PENDING, not EARNED: the money turns real when this person actually works.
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
    return { linked: true, rewardPaise: amountPaise, status: 'PENDING' as const };
  }

  /**
   * Called when a shift is approved. Idempotent by the (referee, kind) unique
   * index; the monthly cap is applied here so a bulk approve can never exceed it.
   * Returns the rewards granted (empty when there is nothing to do).
   */
  async onShiftApproved(refereeAccountId: bigint) {
    const referee = await this.prisma.account.findUnique({
      where: { id: refereeAccountId },
      select: { referredByAccountId: true },
    });
    const referrerId = referee?.referredByAccountId;
    if (!referrerId) return { granted: 0, amountPaise: 0 };

    const already = await this.prisma.referralReward.findFirst({
      where: { refereeAccountId, kind: 'FIRST_GIG' },
      select: { id: true },
    });
    if (already) return { granted: 0, amountPaise: 0 };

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
      // Cap reached — record the attempt as REJECTED so support can explain it.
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
        .catch(() => undefined); // duplicate = already handled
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
}

/** 9843012345 → 98••••2345 — enough for the owner to recognise, not enough to leak. */
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const last10 = digits.slice(-10);
  if (last10.length < 10) return '••••';
  return `${last10.slice(0, 2)}••••${last10.slice(-4)}`;
}
