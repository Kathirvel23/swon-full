import { api } from '@/api/client';

/**
 * Switch role (conversion) — one open request per account. The server decides
 * what is allowed (role present, target differs, not a duplicate); this client
 * only carries the request and its status, and never guesses the outcome.
 */

export type RoleChangeRole = 'worker' | 'employer';
export type RoleChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';

export type RoleChangeRequest = {
  publicId: string;
  fromRole: RoleChangeRole;
  toRole: RoleChangeRole;
  reason: string;
  status: RoleChangeStatus;
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  /** Work kind the user asked for — worker targets only. */
  workType: 'DAILY' | 'CONTRACT' | null;
};

export const roleChangeApi = {
  /** Latest request in any status (null when the account never asked). */
  latest: (): Promise<{ request: RoleChangeRequest | null }> => api.get('/me/role-change'),
  /** Ask to switch. A repeat submit returns the open request instead of stacking. */
  request: (input: {
    toRole: RoleChangeRole;
    reason: string;
    workType?: 'DAILY' | 'CONTRACT';
  }): Promise<RoleChangeRequest> => api.post('/me/role-change', input),
  /** Take it back while it is still pending. */
  withdraw: (): Promise<RoleChangeRequest> => api.delete('/me/role-change'),
};
