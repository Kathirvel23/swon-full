import { Platform } from 'react-native';

import { AppError } from '@/api/client';
import { MSG91_TOKEN_AUTH, MSG91_WIDGET_ID, isMsg91Configured } from '@/config/env';

/**
 * The MSG91 SDK is native-only: its internal low-level HTTP client
 * (`rawfetch`) unconditionally reads `TurboModuleRegistry` at module load,
 * which react-native-web does not export — so importing the SDK on web (or in
 * the SSR static-render pass) crashes the whole route graph. Keep the import
 * lazy and native-gated; on web the OTP flow fails with a clear error instead
 * of taking the page down.
 */
type Msg91Sdk = typeof import('@msg91comm/sendotp-react-native');

let loadedSdk: Msg91Sdk | null = null;

/** Load the native OTP widget (throws a friendly error on web). */
function loadSdk(): Msg91Sdk {
  if (loadedSdk) return loadedSdk;
  if (Platform.OS === 'web') {
    throw new AppError({
      kind: 'server',
      message: 'OTP verification runs in the mobile app only.',
    });
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- native-only SDK; a static import would break web/SSR
  loadedSdk = require('@msg91comm/sendotp-react-native') as Msg91Sdk;
  return loadedSdk;
}

/**
 * MSG91 OTP Widget SDK wrapper (SecureOTPWidgetT6UF).
 *
 * The widget owns send / resend / verify against MSG91 directly (client-side),
 * returning a widget ACCESS TOKEN once the OTP is verified. That token is NOT a
 * WorkBridge session — the backend re-validates it with MSG91 (server Authkey)
 * via POST /auth/msg91/verify before any WorkBridge JWT is minted. See
 * `src/api/auth.ts#verifyMsg91` and the login/otp screens.
 *
 * Identifier format: mobile with country code and NO "+" (e.g. "919876543210").
 * Every failure is normalised to an AppError so screens can reuse the shared
 * `errorMessage()` UX path.
 */

/** Widget credentials must be present (empty ⇒ simulated backend OTP path). */
export function msg91Available(): boolean {
  return isMsg91Configured;
}

export type Msg91SendResult =
  | { status: 'otp_sent'; reqId: string }
  /** Invisible / one-tap verification: already verified, no OTP entry needed. */
  | { status: 'verified'; accessToken: string };

interface RawResponse {
  type?: 'success' | 'error';
  message?: string;
  'access-token'?: string;
  invisibleVerified?: boolean;
  code?: number;
}

let initPromise: Promise<void> | null = null;

/** Initialise the native widget exactly once, with the PUBLIC widget creds. */
function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = loadSdk().OTPWidget.initializeWidget(MSG91_WIDGET_ID, MSG91_TOKEN_AUTH);
  }
  return initPromise;
}

function fail(response: RawResponse | undefined, fallback: string): never {
  const message =
    response?.type === 'error' && response.message ? response.message : fallback;
  throw new AppError({
    kind: 'validation',
    message,
    code: response?.code != null ? String(response.code) : 'MSG91_OTP_FAILED',
  });
}

/** Indian 10-digit local number → MSG91 identifier (country code, no "+"). */
function toIdentifier(phone10: string): string {
  return `91${phone10.replace(/\D/g, '')}`;
}

/** Send an OTP through the widget. */
export async function sendOtpViaMsg91(phone10: string): Promise<Msg91SendResult> {
  if (!isMsg91Configured) throw new AppError({ kind: 'server', message: 'OTP is not configured' });
  await ensureInitialized();

  const response = (await loadSdk().OTPWidget.sendOTP({ identifier: toIdentifier(phone10) })) as
    | RawResponse
    | undefined;

  if (response?.type === 'success') {
    // Invisible / one-tap verification → MSG91 already verified: token in hand.
    if (response['access-token']) {
      return { status: 'verified', accessToken: response['access-token'] };
    }
    if (response.message) {
      return { status: 'otp_sent', reqId: response.message };
    }
  }
  fail(response, 'Could not send the code. Please try again.');
}

/**
 * Verify the entered OTP. Returns the widget access-token to be validated
 * server-side — never treated as authentication on its own.
 */
export async function verifyOtpViaMsg91(reqId: string, otp: string): Promise<{ accessToken: string }> {
  if (!isMsg91Configured) throw new AppError({ kind: 'server', message: 'OTP is not configured' });
  await ensureInitialized();

  const response = (await loadSdk().OTPWidget.verifyOTP({ reqId, otp })) as RawResponse | undefined;

  if (response?.type === 'success') {
    const token = response['access-token'] ?? response.message;
    if (token) return { accessToken: token };
  }
  fail(response, "That code didn't match. Check the message and try again.");
}

/**
 * Widget retry channel codes (matches the SDK's own RETRY_CHANNELS map).
 * The widget's "RETRY" process is configured for SMS in the MSG91 dashboard,
 * but this product is WhatsApp-first — so resend asks for WhatsApp explicitly
 * instead of silently falling back to SMS. 11=SMS, 4=VOICE, 3=EMAIL, 12=WHATSAPP.
 */
const RETRY_CHANNEL_WHATSAPP = 12;

/** Resend the OTP, explicitly on WhatsApp (never a silent SMS/voice fallback). */
export async function retryOtpViaMsg91(reqId: string): Promise<{ reqId: string }> {
  if (!isMsg91Configured) throw new AppError({ kind: 'server', message: 'OTP is not configured' });
  await ensureInitialized();

  const response = (await loadSdk().OTPWidget.retryOTP({
    reqId,
    retryChannel: RETRY_CHANNEL_WHATSAPP,
  })) as RawResponse | undefined;

  if (response?.type === 'success') {
    return { reqId: response.message || reqId };
  }
  fail(response, 'Could not resend the code. Please try again.');
}
