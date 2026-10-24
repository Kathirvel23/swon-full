/**
 * Public runtime configuration for the mobile app.
 *
 * EXPO_PUBLIC_* values are inlined into the app bundle at build time — they are
 * PUBLIC by definition. Secrets must never live here (architecture §30).
 */

const rawApiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();

/** Runtime environment label (development / staging / production). */
export const APP_ENV = (process.env.EXPO_PUBLIC_APP_ENV ?? 'development').trim();

/**
 * Production builds FAIL CLOSED (release hardening, 2026-10-23). Before this,
 * a bundle built without the env fell back to localhost and shipped an app that
 * could never reach the backend. Now a production bundle must carry an explicit
 * https API URL, and the build stops here if it does not.
 */
if (APP_ENV === 'production') {
  if (rawApiBaseUrl.length === 0) {
    throw new Error('EXPO_PUBLIC_API_URL is required for a production build (see .env.example).');
  }
  if (!rawApiBaseUrl.startsWith('https://')) {
    throw new Error(`EXPO_PUBLIC_API_URL must be https in production (got "${rawApiBaseUrl}").`);
  }
}

/** Versioned API base, no trailing slash. Localhost is a DEV-ONLY fallback. */
export const API_BASE_URL = (rawApiBaseUrl || 'http://localhost:3000/api/v1').replace(/\/+$/, '');

// ---------------------------------------------------------------------------
// MSG91 OTP Widget (SecureOTPWidgetT6UF) — PUBLIC widget credentials.
//
// These are the widget-scoped id + client token from the MSG91 dashboard (NOT
// the account Authkey — that never leaves the backend). They are public by
// design, like the widget credentials MSG91 embeds in web pages.
// ---------------------------------------------------------------------------
const rawWidgetId = process.env.EXPO_PUBLIC_MSG91_WIDGET_ID ?? '';
const rawTokenAuth = process.env.EXPO_PUBLIC_MSG91_TOKEN_AUTH ?? '';

export const MSG91_WIDGET_ID = rawWidgetId.trim();
export const MSG91_TOKEN_AUTH = rawTokenAuth.trim();

/**
 * Digits the MSG91 widget (SecureOTPWidgetT6UF) is configured to send. The
 * simulated backend OTP path uses 6 — the screen derives its box count from the
 * active path, not from a hardcoded constant.
 */
export const MSG91_OTP_LENGTH = 4;

/**
 * True when the MSG91 widget credentials are present. When false the login
 * screen falls back to the simulated backend OTP (OTP_SIM) so local dev without
 * MSG91 still works; production sets the two EXPO_PUBLIC_MSG91_* values.
 */
export const isMsg91Configured = MSG91_WIDGET_ID.length > 0 && MSG91_TOKEN_AUTH.length > 0;
