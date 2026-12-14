import { PrismaService } from '../prisma/prisma.service.js';
export declare class ReferralsService {
    private readonly prisma;
    private readonly log;
    constructor(prisma: PrismaService);
    private numo;
    signupPaise(): number;
    gigPaise(): number;
    capPaise(): number;
    claimDays(): number;
    private monthStart;
    private isUniqueViolation;
    ensureCode(accountId: bigint): Promise<string>;
    me(accountId: bigint): Promise<{
        code: string;
        shareUrl: string;
        invited: number;
        pendingPaise: number;
        pendingCount: number;
        earnedPaise: number;
        capPaise: number;
        capRemainingPaise: number;
        rules: {
            signupPaise: number;
            gigPaise: number;
            claimDays: number;
        };
        rewards: {
            kind: string;
            status: string;
            amountPaise: number;
            createdAt: string;
            approvedAt: string | null;
            invitedPhone: string | null;
        }[];
    }>;
    claim(accountId: bigint, rawCode: string): Promise<{
        linked: boolean;
        rewardPaise: number;
        status: "PENDING";
    }>;
    onShiftApproved(refereeAccountId: bigint): Promise<{
        granted: number;
        amountPaise: number;
    }>;
}
