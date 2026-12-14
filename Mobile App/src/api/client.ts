import { API_BASE_URL } from '@/config/env';
import { useSession } from '@/store/session';

/**
 * API transport layer (architecture §6/§14/§24).
 * Single choke point for: auth header injection, the versioned base URL, the
 * response envelopes, and normalization of every failure into an AppError.
 * Screens never call fetch directly — endpoint functions are added per module wave.
 */

/** Client-side failure taxonomy (architecture §24). */
export type AppErrorKind =
  | 'network'
  | 'validation'
  | 'auth'
  | 'permission'
  | 'not_found'
  | 'conflict'
  | 'rate_limit'
  | 'too_large'
  | 'timeout'
  | 'server'
  | 'unknown';

import { friendlyMessage } from '@/lib/errorCopy';

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly code?: string;
  readonly status?: number;
  readonly requestId?: string;
  readonly details?: unknown;

  constructor(init: {
    kind: AppErrorKind;
    message: string;
    code?: string;
    status?: number;
    requestId?: string;
    details?: unknown;
  }) {
    super(init.message);
    this.name = 'AppError';
    this.kind = init.kind;
    this.code = init.code;
    this.status = init.status;
    this.requestId = init.requestId;
    this.details = init.details;
  }
}

function kindForStatus(status: number): AppErrorKind {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401) return 'auth';
  if (status === 403) return 'permission';
  if (status === 404) return 'not_found';
  if (status === 413) return 'too_large';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate_limit';
  if (status >= 500) return 'server';
  return 'unknown';
}

/** Error envelope shape sent by the backend (architecture §24). */
type ErrorEnvelope = {
  error?: { code?: string; message?: string; details?: unknown; requestId?: string };
};

type RequestOptions = {
  body?: unknown;
  /** Multipart upload — content-type is left to the runtime (boundary!). */
  formData?: FormData;
  /** Override the session token (undefined = read current session). */
  accessToken?: string | null;
  /** Extra request headers (e.g. Idempotency-Key on apply/decisions — §8). */
  headers?: Record<string, string>;
  /** Internal: set after one silent-refresh retry to prevent loops. */
  retried?: boolean;
};

/**
 * Silent refresh (§15): rotate the stored pair once and persist it.
 *
 * Result is a discriminated union so callers can tell a definitive rejection
 * (wipe the session) apart from a transient failure (keep it and retry).
 * A module-level promise makes refresh single-flight: concurrent 401s share
 * ONE exchange instead of racing and invalidating each other's rotated token.
 */
type RefreshOutcome =
  | { status: 'ok'; accessToken: string }
  | { status: 'invalid' } // backend definitively rejected the stored pair
  | { status: 'unavailable' }; // transient (network/5xx) — keep the session

let refreshInFlight: Promise<RefreshOutcome> | null = null;

export function refreshSession(): Promise<RefreshOutcome> {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function performRefresh(): Promise<RefreshOutcome> {
  const { refreshToken, setTokens } = useSession.getState();
  if (!refreshToken) return { status: 'invalid' };
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    // Definitive rejection: the stored pair is dead (expired / rotated / reused).
    if (res.status === 401) return { status: 'invalid' };
    // 5xx / unexpected 4xx / malformed body → retryable; never wipe the session.
    if (!res.ok) return { status: 'unavailable' };
    const payload = (await res.json()) as {
      data?: { accessToken?: string; refreshToken?: string };
    };
    const access = payload.data?.accessToken;
    const refresh = payload.data?.refreshToken;
    if (!access || !refresh) return { status: 'unavailable' };
    await setTokens(access, refresh);
    return { status: 'ok', accessToken: access };
  } catch {
    return { status: 'unavailable' };
  }
}

async function request<T>(path: string, method: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = { accept: 'application/json' };

  const token =
    options.accessToken !== undefined ? options.accessToken : useSession.getState().accessToken;
  if (token) headers.authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.headers) Object.assign(headers, options.headers);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        options.formData !== undefined
          ? options.formData
          : options.body !== undefined
            ? JSON.stringify(options.body)
            : undefined,
    });
  } catch {
    throw new AppError({
      kind: 'network',
      message: 'Network request failed. Check your connection and try again.',
    });
  }

  const headerRequestId = response.headers.get('x-request-id') ?? undefined;

  // Expired access token → silent refresh once, then retry the same request.
  if (response.status === 401 && !options.retried && path !== '/auth/refresh') {
    const outcome = await refreshSession();
    if (outcome.status === 'ok') {
      return request<T>(path, method, { ...options, accessToken: outcome.accessToken, retried: true });
    }
    if (outcome.status === 'invalid') {
      // The stored pair is definitively dead → clear it; the role guards listen
      // to the session-expired signal and redirect to /login.
      await useSession.getState().clearSession();
    } else {
      // Transient refresh failure → KEEP the session; surface a retryable error
      // instead of the raw 401 (which would bounce the user to /login).
      throw new AppError({
        kind: 'network',
        message: 'Session refresh failed. Check your connection and try again.',
      });
    }
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const envelope = (payload ?? {}) as ErrorEnvelope;
    // Stale claims after onboarding (role granted AFTER the token was minted):
    // refresh re-reads role from the account row (§15), then retry once.
    if (response.status === 403 && !options.retried && envelope.error?.code === 'ROLE_REQUIRED') {
      const outcome = await refreshSession();
      if (outcome.status === 'ok') {
        return request<T>(path, method, { ...options, accessToken: outcome.accessToken, retried: true });
      }
      // invalid/unavailable: fall through and throw the original 403
    }
    throw new AppError({
      kind: kindForStatus(response.status),
      message:
        envelope.error?.message ?? `Request failed (${response.status}). Please try again.`,
      code: envelope.error?.code,
      status: response.status,
      requestId: envelope.error?.requestId ?? headerRequestId,
      details: envelope.error?.details,
    });
  }

  // Success envelope: every endpoint returns { data } (lists also carry meta).
  // Helper types are the INNER payload — unwrap exactly once, here.
  if (payload !== null && typeof payload === 'object' && !Array.isArray(payload) && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/**
 * Multipart PUT over XHR — the fallback for RN's fetch.
 *
 * React Native reports EVERY local body failure (an unreadable file part, a
 * rejected multipart body) as "Network request failed", with no status and no
 * server log line. The XHR path drives the same networking module differently
 * and does land where fetch throws before a byte leaves the device. Same
 * envelope unwrapping and the same AppError taxonomy as `request`.
 */
function requestXhr<T>(path: string, method: string, formData: FormData): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const token = useSession.getState().accessToken;

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.setRequestHeader('accept', 'application/json');
    if (token) xhr.setRequestHeader('authorization', `Bearer ${token}`);
    xhr.timeout = 60_000;

    xhr.onload = () => {
      let payload: unknown = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (
          payload !== null &&
          typeof payload === 'object' &&
          !Array.isArray(payload) &&
          'data' in payload
        ) {
          resolve((payload as { data: T }).data);
          return;
        }
        resolve(payload as T);
        return;
      }
      const envelope = (payload ?? {}) as ErrorEnvelope;
      reject(
        new AppError({
          kind: kindForStatus(xhr.status),
          message:
            envelope.error?.message ?? `Request failed (${xhr.status}). Please try again.`,
          code: envelope.error?.code,
          status: xhr.status,
          requestId: envelope.error?.requestId,
        }),
      );
    };
    xhr.onerror = () =>
      reject(
        new AppError({
          kind: 'network',
          message: 'Network request failed. Check your connection and try again.',
        }),
      );
    xhr.ontimeout = () =>
      reject(
        new AppError({
          kind: 'timeout',
          message: 'The upload took too long. Try a smaller photo or a better connection.',
        }),
      );
    xhr.send(formData);
  });
}

/** Typed transport for /api/v1. Endpoint helpers are added as modules are built. */
export const api = {
  get: <T>(path: string): Promise<T> => request<T>(path, 'GET'),
  post: <T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> =>
    request<T>(path, 'POST', { ...options, body }),
  patch: <T>(path: string, body?: unknown): Promise<T> => request<T>(path, 'PATCH', { body }),
  put: <T>(path: string, body?: unknown): Promise<T> => request<T>(path, 'PUT', { body }),
  delete: <T>(path: string): Promise<T> => request<T>(path, 'DELETE'),
  /** Multipart POST (photo upload etc.) — Authorization injected, no JSON content-type. */
  upload: <T>(path: string, formData: FormData): Promise<T> =>
    request<T>(path, 'POST', { formData }),
  /** Same POST over XHR — used when fetch throws before sending (see requestXhr). */
  uploadXhr: <T>(path: string, formData: FormData): Promise<T> =>
    requestXhr<T>(path, 'POST', formData),
  /** Multipart PUT (KYC presigned upload target — §20 direct-to-storage flow). */
  uploadPut: <T>(path: string, formData: FormData): Promise<T> =>
    request<T>(path, 'PUT', { formData }),
  /** Same PUT over XHR — used when fetch throws before sending (see requestXhr). */
  uploadPutXhr: <T>(path: string, formData: FormData): Promise<T> =>
    requestXhr<T>(path, 'PUT', formData),
};

/** User-facing message for any thrown value (AppError → server copy, else generic). */
export function errorMessage(error: unknown): string {
  if (error instanceof AppError) {
    // Every screen shows this sentence, so the translation to plain language
    // lives in one place (lib/errorCopy). Technical codes stay in the logs.
    return friendlyMessage({
      message: error.message,
      status: error.status,
      kind: error.kind,
      details: error.details,
    });
  }
  if (error instanceof Error) return friendlyMessage({ message: error.message });
  return 'Something went wrong. Please try again.';
}
