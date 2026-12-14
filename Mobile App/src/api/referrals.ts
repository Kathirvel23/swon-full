import { api } from './client';

/** One reward row as the API returns it (amounts are paise, like every money field). */
export type ReferralReward = {
  kind: 'SIGNUP' | 'FIRST_GIG' | string;
  status: 'PENDING' | 'EARNED' | 'PAID' | 'REJECTED' | string;
  amountPaise: number;
  createdAt: string;
  approvedAt: string | null;
  invitedPhone: string | null;
};

export type ReferralSummary = {
  code: string;
  shareUrl: string;
  invited: number;
  pendingPaise: number;
  pendingCount: number;
  earnedPaise: number;
  capPaise: number;
  capRemainingPaise: number;
  rules: { signupPaise: number; gigPaise: number; claimDays: number };
  rewards: ReferralReward[];
};

export const referralsApi = {
  me: () => api.get<ReferralSummary>('/referrals/me'),

  claim: (code: string) =>
    api.post<{ linked: boolean; rewardPaise: number; status: 'PENDING' }>('/referrals/claim', {
      code: code.trim().toUpperCase(),
    }),
};
