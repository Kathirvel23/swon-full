import { AppError, api } from '@/api/client';

/**
 * H1 auth/profile endpoints (§14 rows 1–4). Types are hand-rolled mirrors of
 * packages/contracts — the mobile app doesn't consume the shared package yet
 * (typecheck-only workspace; revisit when the app grows shared validation).
 */

export type OtpRequestResult = {
  challengeId: string;
  cooldownSec: number;
  expiresSec: number;
  /** DEV builds only — the real SMS carries the code. */
  devCode?: string;
};

export type AccountSummary = {
  publicId: string;
  role: 'worker' | 'employer' | 'admin' | null;
  status: string;
  phoneMasked: string;
  isNewAccount: boolean;
  profileCompletePct: number;
  kycStatus: string;
};

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresInSec: number;
};

export type OtpVerifyResult = TokenPair & { account: AccountSummary };

export type OnboardWorkerInput = {
  role: 'worker';
  fullName: string;
  /** Calendar date, "YYYY-MM-DD" — adult only (18+). */
  dateOfBirth?: string;
  /** Optional contact email — never verified. */
  email?: string;
  city?: string;
  areaId?: string;
  bio?: string;
  /** Field of work — up to 3 catalog skill publicIds chosen at onboarding. */
  skills?: string[];
  /** Engagement preference — mutually exclusive. */
  workType?: 'DAILY' | 'CONTRACT';
};

export type OnboardEmployerInput = {
  role: 'employer';
  orgName: string;
  orgType?: 'INDIVIDUAL' | 'FIRM' | 'COMPANY' | 'GOVT' | 'NGO';
  contactName: string;
  city: string;
  areaId: string;
  addressLine: string;
};

export type OnboardInput = OnboardWorkerInput | OnboardEmployerInput;

export type WorkerProfileDto = {
  publicId: string;
  fullName: string;
  photoUrl?: string | null;
  city?: string | null;
  area?: { publicId: string; name: string } | null;
  bio?: string | null;
  experienceYears?: number | null;
  openToWork: boolean;
  workType?: 'DAILY' | 'CONTRACT' | null;
  skills: { skillId: string; name: string; yearsHint?: number | null }[];
  avgRatingMilli: number;
  ratingsCount: number;
  jobsDoneCount: number;
  profileCompletePct: number;
  kycBadge: boolean;
  availability: { publicId: string; date: string; fromTime: string; toTime: string; areaId?: string | null }[];
};

export type OrgDto = {
  publicId: string;
  orgName: string;
  orgType: 'INDIVIDUAL' | 'FIRM' | 'COMPANY' | 'GOVT' | 'NGO';
  contactName: string;
  city: string;
  area: { publicId: string; name: string };
  addressLine: string;
  verificationStatus: string;
  avgRatingMilli: number;
  ratingsCount: number;
  jobsPostedCount: number;
  completenessPct: number;
};

export type MeDto = {
  account: { publicId: string; role: 'worker' | 'employer' | 'admin' | null; phoneMasked: string; status: string };
  workerProfile: WorkerProfileDto | null;
  org: OrgDto | null;
  notificationPrefs: { pushEnabled: boolean; smsEnabled: boolean; quietHours?: string | null };
};

export type WorkerProfilePatch = {
  fullName?: string;
  bio?: string;
  city?: string;
  areaId?: string;
  experienceYears?: number;
  openToWork?: boolean;
  workType?: 'DAILY' | 'CONTRACT';
};

export type OrgPatch = {
  orgName?: string;
  orgType?: 'INDIVIDUAL' | 'FIRM' | 'COMPANY' | 'GOVT' | 'NGO';
  contactName?: string;
  city?: string;
  areaId?: string;
  addressLine?: string;
  panRef?: string | null;
  gstin?: string | null;
};

export type AvailabilitySlotInput = { date: string; fromTime: string; toTime: string; areaId?: string };

export type CatalogArea = {
  publicId: string;
  city: string;
  name: string;
  nameTa?: string | null;
  /** Approximate centroid — used to snap a GPS fix to the nearest area. */
  lat?: number | null;
  lng?: number | null;
};
export type CatalogSkill = {
  publicId: string;
  name: string;
  code: string;
  categoryId?: string | null;
  categoryName?: string | null;
};
export type Catalog = { areas: CatalogArea[]; skills: CatalogSkill[]; categories: { publicId: string; code: string; name: string }[] };


export const authApi = {
  requestOtp: (phone: string): Promise<OtpRequestResult> =>
    api.post<OtpRequestResult>('/auth/otp/request', { phone }),
  verifyOtp: (challengeId: string, code: string): Promise<OtpVerifyResult> =>
    api.post<OtpVerifyResult>('/auth/otp/verify', { challengeId, code }),
  /**
   * MSG91 widget login: exchange the widget access-token for a WorkBridge token
   * pair. The server validates the token with MSG91 first — the response shape
   * is identical to verifyOtp, so callers use the same session handling.
   */
  verifyMsg91: (accessToken: string): Promise<OtpVerifyResult> =>
    api.post<OtpVerifyResult>('/auth/msg91/verify', { accessToken }),
  logout: (refreshToken: string): Promise<{ ok: boolean }> =>
    api.post<{ ok: boolean }>('/auth/logout', { refreshToken }),
  sessions: (): Promise<{ sessions: unknown[] }> =>
    api.get<{ sessions: unknown[] }>('/auth/sessions'),
  me: (): Promise<MeDto> => api.get<MeDto>('/me'),
  onboard: (input: OnboardInput): Promise<MeDto & { role: 'worker' | 'employer' }> =>
    api.post<MeDto & { role: 'worker' | 'employer' }>('/me/onboarding', input),
  catalog: (): Promise<Catalog> => api.get<Catalog>('/catalog'),
  // --- H2 profile management ---
  patchWorker: (input: WorkerProfilePatch): Promise<WorkerProfileDto> =>
    api.patch<WorkerProfileDto>('/me', input),
  patchOrg: (input: OrgPatch): Promise<OrgDto> =>
    api.patch<OrgDto>('/me/org', input),
  putSkills: (skills: { skillId: string; yearsHint?: number }[]): Promise<WorkerProfileDto> =>
    api.put<WorkerProfileDto>('/me/skills', { skills }),
  putAvailability: (slots: AvailabilitySlotInput[]): Promise<{ slots: unknown[] }> =>
    api.put<{ slots: unknown[] }>('/me/availability', { slots }),
  uploadPhoto: async (file: { uri: string; name: string; type: string }): Promise<{ storageKey: string; photoUrl: string }> => {
    // Same two on-device failure modes the KYC upload already survives:
    // 1. the Android picker can return a content:// URI that RN's multipart
    //    builder cannot read, and 2. RN reports every local body failure as
    //    "Network request failed" (no status, no server line). Copy to a real
    //    file path and, if fetch still throws, retry once over XHR.
    let uri = file.uri;
    if (uri.startsWith('content://')) {
      try {
        const FS = await import('expo-file-system/legacy');
        const dir = `${FS.cacheDirectory}photo-upload`;
        await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => undefined);
        const dest = `${dir}/profile-${Date.now()}.${uri.includes('png') ? 'png' : 'jpg'}`;
        await FS.copyAsync({ from: uri, to: dest });
        uri = dest;
      } catch {
        // keep the original URI; the XHR retry below may still land it
      }
    }
    const build = () => {
      const form = new FormData();
      form.append('file', { uri, name: file.name, type: file.type } as unknown as Blob);
      return form;
    };
    try {
      return await api.upload<{ storageKey: string; photoUrl: string }>('/me/photo', build());
    } catch (error) {
      if (error instanceof AppError && error.kind === 'network') {
        return api.uploadXhr<{ storageKey: string; photoUrl: string }>('/me/photo', build());
      }
      throw error;
    }
  },
};
