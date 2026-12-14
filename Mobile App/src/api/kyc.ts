import { AppError, api } from './client';

/**
 * Wave 2 API — KYC (M5 lifecycle) + notification inbox (M3-core).
 * Endpoints mirror packages/contracts kyc.ts / notifications.ts exactly.
 */

export type KycStatus = 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED';
export type KycIdType = 'AADHAAR' | 'PAN' | 'VOTER' | 'DRIVING' | 'PASSPORT';
export type KycDocType = 'ID_FRONT' | 'ID_BACK' | 'SELFIE' | 'ADDRESS_PROOF';

export interface KycDocumentMeta {
  publicId: string;
  docType: KycDocType;
  uploadedAt: string;
  sizeBytes: number;
  mime: string;
}

export interface KycSubmission {
  publicId: string;
  status: KycStatus;
  idType: KycIdType;
  idNumberMasked: string;
  attempts: number;
  maxAttempts: number;
  rejectionReason?: string | null;
  documents: KycDocumentMeta[];
  submittedAt?: string | null;
  decidedAt?: string | null;
  createdAt: string;
}

export interface NotificationItem {
  publicId: string;
  eventKey: string;
  titleKey: string;
  bodyParams?: Record<string, string | number | boolean> | null;
  context?: { type: string; publicId: string } | null;
  readAt?: string | null;
  createdAt: string;
}

/**
 * `<origin>/api/v1/kyc/upload/<ticket>` → `/kyc/upload/<ticket>`, because the
 * transport already prefixes `API_BASE_URL` (which ends in `/api/v1`).
 */
function ticketPath(uploadUrl: string): string {
  const noOrigin = uploadUrl.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, '');
  const noVersion = noOrigin.replace(/^\/api\/v\d+/i, '');
  return noVersion.startsWith('/') ? noVersion : `/${noVersion}`;
}

/**
 * RN's multipart body builder opens the URI as a file path, so a `content://`
 * URI from the Android photo picker throws before any byte is sent. Copy it into
 * the app cache first and upload that file path instead. Falls back to the
 * original URI (and the XHR retry) when the copy is not possible.
 */
async function readableUri(uri: string): Promise<string> {
  if (!uri.startsWith('content://')) return uri;
  try {
    const FS = await import('expo-file-system/legacy');
    const dir = `${FS.cacheDirectory}kyc-upload`;
    await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => undefined);
    const dest = `${dir}/id-${Date.now()}.${uri.includes('png') ? 'png' : 'jpg'}`;
    await FS.copyAsync({ from: uri, to: dest });
    return dest;
  } catch {
    return uri;
  }
}

/** React Native reads `uri`, `name` and `type` off a file part (not `mimeType`). */
function filePart(uri: string, name: string, type: string): FormData {
  const form = new FormData();
  form.append('file', { uri, name, type } as unknown as Blob);
  return form;
}

export const kycApi = {
  active: () => api.get<{ submission: KycSubmission | null }>('/kyc'),

  create: (input: { idType: KycIdType; idNumber: string; consentAccepted: true; consentVersion: string }) =>
    api.post<{ submission: KycSubmission }>('/kyc', input),

  ticket: (docType: KycDocType) =>
    api.post<{ uploadUrl: string; documentId: string; maxBytes: number; expiresSec: number }>(
      '/kyc/documents/upload-ticket',
      { docType },
    ),

  /**
   * Absolute presigned URL → same-origin path, multipart PUT.
   *
   * Two failure modes this has to survive, both observed on device:
   *   1. The ticket URL already carries `/api/v1`, and the transport prefixes
   *      API_BASE_URL again → `/api/v1/api/v1/kyc/upload/<ticket>` → 404.
   *   2. The picker can hand back a `content://` URI that RN's multipart body
   *      builder cannot read, and the app reports it as "Network request failed".
   */
  upload: async (uploadUrl: string, uri: string, fileName: string, mimeType: string) => {
    const path = ticketPath(uploadUrl);
    const source = await readableUri(uri);
    try {
      return await api.uploadPut<{ document: KycDocumentMeta }>(
        path,
        filePart(source, fileName, mimeType),
      );
    } catch (error) {
      // fetch threw before sending (its blanket "network" error covers every
      // local body failure) → retry once over XHR with a fresh FormData.
      if (error instanceof AppError && error.kind === 'network') {
        return api.uploadPutXhr<{ document: KycDocumentMeta }>(
          path,
          filePart(source, fileName, mimeType),
        );
      }
      throw error;
    }
  },

  submit: () => api.post<{ submission: KycSubmission }>('/kyc/submit'),
};

export const notificationsApi = {
  list: (opts: { unread?: boolean; cursor?: string; limit?: number } = {}) => {
    const params = new URLSearchParams();
    if (opts.unread) params.set('unread', 'true');
    if (opts.cursor) params.set('cursor', opts.cursor);
    if (opts.limit) params.set('limit', String(opts.limit));
    const qs = params.toString();
    // Transport unwraps {data}; cursor meta is not surfaced in V1 UI (no load-more yet).
    return api.get<NotificationItem[]>(`/notifications${qs ? `?${qs}` : ''}`);
  },

  unreadCount: () => api.get<{ unread: number }>('/notifications/unread-count'),

  markAllRead: () => api.post<{ unread: number }>('/notifications/read', { all: true }),
};
