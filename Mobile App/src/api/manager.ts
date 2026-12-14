import { api } from '@/api/client';

/**
 * Venue manager ("supervisor") API.
 *
 * A supervisor is invited to one job by phone. On their first login the backend
 * binds the invite to their account and gives them the employer role, so the
 * roster / approve / proof calls are the ordinary attendance ones — these
 * endpoints only answer "which jobs am I allowed to open?" and "invite someone".
 */
export type ManagerJob = {
  publicId: string;
  name: string;
  job: { publicId: string; title: string; status: string; dates: string[] };
};

export type ManagerInvite = {
  publicId: string;
  name: string;
  phone: string;
  jobPublicId: string;
  jobTitle: string;
  linked: boolean;
};

export const managerApi = {
  myJobs: () => api.get<{ managers: ManagerJob[] }>('/manager/my-jobs'),

  invite: (jobPublicId: string, phone: string, name: string) =>
    api.post<{ manager: ManagerInvite }>('/manager/invites', { jobPublicId, phone, name }),

  revoke: (publicId: string) => api.delete<{ revoked: boolean }>(`/manager/invites/${publicId}`),
};
