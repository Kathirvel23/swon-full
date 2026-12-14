import { type AuthenticatedRequest } from '../common/guards.js';
import { ReferralsService } from './referrals.service.js';
export declare class ReferralsController {
    private readonly referrals;
    constructor(referrals: ReferralsService);
    me(req: AuthenticatedRequest): Promise<{
        data: {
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
        };
    }>;
    claim(req: AuthenticatedRequest, body: {
        code?: string;
    }): Promise<{
        data: {
            linked: boolean;
            rewardPaise: number;
            status: "PENDING";
        };
    }>;
}
