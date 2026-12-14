import { Injectable, Logger } from '@nestjs/common';

import { ApiError } from '../common/api-error.js';

/**
 * MSG91 OTP Widget — server-side access-token verification (§ Phase: MSG91 OTP).
 *
 * Flow (official, per https://docs.msg91.com/otp-widget):
 *   mobile widget  : sendOTP → reqId → verifyOTP → { access-token }
 *   backend        : POST /widget/verifyAccessToken { access-token } + authkey
 *                    → { type: "success", message: "<identifier>" }
 *
 * The client NEVER proves authentication by its own success flag: the widget
 * access-token must round-trip through MSG91 here before a WorkBridge session is
 * minted. The server Authkey lives only in this process (env), never the app.
 *
 * The port is injected (MSG91_VERIFIER) so AuthService unit tests can substitute
 * a fake verifier with no network.
 */
export interface Msg91VerifiedUser {
  /** Verified identifier returned by MSG91 (mobile with country code, or email). */
  identifier: string;
}

export interface Msg91VerifierPort {
  verifyAccessToken(accessToken: string): Promise<Msg91VerifiedUser>;
}

export const MSG91_VERIFIER = Symbol('MSG91_VERIFIER');

export interface Msg91VerifierOpts {
  /** Server-only MSG91 authkey — the account-level secret (never client-side). */
  authkey: string;
  /** Widget API base (overridable for tests / regional hosts). */
  baseUrl: string;
}

interface VerifyAccessTokenResponse {
  type?: string;
  message?: string;
  /** Provider error code, e.g. 701 (bad access-token) or 418 (egress IP not allow-listed). */
  code?: string | number;
}

@Injectable()
export class Msg91WidgetVerifier implements Msg91VerifierPort {
  private readonly logger = new Logger('MSG91:Verify');

  constructor(private readonly opts: Msg91VerifierOpts) {}

  async verifyAccessToken(accessToken: string): Promise<Msg91VerifiedUser> {
    if (this.opts.authkey.length === 0) {
      // Deployment misconfiguration, not a user error — 503, retryable.
      throw new ApiError('SERVICE_UNAVAILABLE', 'MSG91 is not configured on the server');
    }

    let response: Response;
    try {
      response = await fetch(`${this.opts.baseUrl}/verifyAccessToken`, {
        method: 'POST',
        headers: { authkey: this.opts.authkey, 'content-type': 'application/json' },
        body: JSON.stringify({ 'access-token': accessToken }),
      });
    } catch (error) {
      // Never log the token/secret — only the transport failure reason.
      this.logger.error(`verifyAccessToken network failure: ${(error as Error).message}`);
      throw new ApiError('SERVICE_UNAVAILABLE', 'Could not reach the OTP provider — try again');
    }

    const body = await this.parseJson(response);
    const succeeded =
      response.ok &&
      body.type === 'success' &&
      typeof body.message === 'string' &&
      body.message.trim().length > 0;

    if (!succeeded) {
      // Provider error text only (e.g. "invalid access-token", code 701/418) —
      // the access-token and authkey are never logged. The code distinguishes a
      // bad token from an egress-IP rejection, which is what broke production.
      this.logger.warn(
        `verifyAccessToken rejected (http ${response.status}, type=${body.type ?? 'unknown'}, code=${body.code ?? 'n/a'}, provider=${body.message ?? 'n/a'})`,
      );
      throw new ApiError('MSG91_VERIFY_FAILED', 'OTP verification failed — please try again');
    }

    return { identifier: body.message!.trim() };
  }

  private async parseJson(response: Response): Promise<VerifyAccessTokenResponse> {
    try {
      return (await response.json()) as VerifyAccessTokenResponse;
    } catch {
      return {};
    }
  }
}

/**
 * Server-side OTP Widget client — send + verify through the same MSG91 widget
 * the mobile app uses (SecureOTPWidgetT6UF: 4 digits, WhatsApp channel 12).
 *
 * WHY: the widget is the only WhatsApp OTP this MSG91 account is set up for —
 * no WhatsApp Business template or sender number is registered, while the
 * widget already sends 4-digit WhatsApp codes. Calling it server-side lets the
 * admin console keep its own 4-digit dialog without the mobile SDK.
 *
 * Needs MSG91_WIDGET_ID + MSG91_WIDGET_TOKEN + MSG91_AUTHKEY and the widget's
 * web integration enabled in the MSG91 dashboard (allowed domain). Until that
 * switch is on MSG91 answers "Web requests are not allowed for this widget",
 * which sendOtp() turns into an actionable SERVICE_UNAVAILABLE.
 */
export interface Msg91WidgetOtpPort {
  readonly configured: boolean;
  /** Send the widget OTP → MSG91 reqId. */
  sendOtp(identifier: string): Promise<string>;
  /** Verify the code with the widget → widget access-token (JWT). */
  verifyOtp(identifier: string, otp: string, reqId: string): Promise<string>;
}

export const MSG91_WIDGET_OTP = Symbol('MSG91_WIDGET_OTP');

interface WidgetOtpResponse {
  type?: string;
  message?: string;
  hasError?: boolean;
  code?: string | number;
}

@Injectable()
export class Msg91WidgetOtpClient implements Msg91WidgetOtpPort {
  private readonly logger = new Logger('MSG91:WidgetOTP');

  constructor(
    private readonly opts: {
      authkey: string;
      widgetId: string;
      tokenAuth: string;
      baseUrl: string;
      origin: string;
      timeoutMs: number;
    },
  ) {}

  get configured(): boolean {
    return (
      this.opts.authkey.trim().length > 0 &&
      this.opts.widgetId.trim().length > 0 &&
      this.opts.tokenAuth.trim().length > 0
    );
  }

  async sendOtp(identifier: string): Promise<string> {
    const body = await this.call('/sendOtp', {
      widgetId: this.opts.widgetId.trim(),
      identifier,
      tokenAuth: this.opts.tokenAuth.trim(),
    });
    if (body.type !== 'success' || typeof body.message !== 'string' || body.message.trim().length === 0) {
      const text = body.message ?? `code ${body.code ?? 'unknown'}`;
      this.logger.error(`widget sendOtp failed: ${text}`);
      if (/web requests are not allowed/i.test(text) || /ipblocked|ip blocked/i.test(text)) {
        // Both messages are MSG91 account switches, not code faults: the API
        // key must allow this server's IP and the widget must allow Web.
        throw new ApiError(
          'SERVICE_UNAVAILABLE',
          'MSG91 is refusing this server: allow the server IP for the authkey and enable Web for widget SecureOTPWidgetT6UF (domain admin.swon.in) in the MSG91 dashboard, then retry — or use console sign-in.',
        );
      }
      throw new ApiError('SERVICE_UNAVAILABLE', 'Could not send the WhatsApp code — try again in a moment');
    }
    return body.message.trim();
  }

  async verifyOtp(identifier: string, otp: string, reqId: string): Promise<string> {
    const body = await this.call('/verifyOtp', {
      widgetId: this.opts.widgetId.trim(),
      identifier,
      otp,
      reqId,
      tokenAuth: this.opts.tokenAuth.trim(),
    });
    if (body.type !== 'success' || typeof body.message !== 'string' || body.message.trim().length === 0) {
      this.logger.warn(`widget verifyOtp rejected (code=${body.code ?? 'n/a'}, msg=${body.message ?? 'n/a'})`);
      throw new ApiError('OTP_INVALID', 'Incorrect code');
    }
    return body.message.trim();
  }

  private async call(path: string, payload: Record<string, unknown>): Promise<WidgetOtpResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
    try {
      const res = await fetch(`${this.opts.baseUrl.replace(/\/+$/, '')}${path}`, {
        method: 'POST',
        headers: {
          authkey: this.opts.authkey.trim(),
          'content-type': 'application/json',
          // The widget validates the referring web origin once its Web
          // integration is on; server-side fetches carry none by default.
          origin: this.opts.origin,
          referer: `${this.opts.origin}/`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      return (await res.json().catch(() => ({}))) as WidgetOtpResponse;
    } catch (error) {
      this.logger.error(`widget ${path} network failure: ${(error as Error).message}`);
      throw new ApiError('SERVICE_UNAVAILABLE', 'Could not reach the OTP provider — try again');
    } finally {
      clearTimeout(timer);
    }
  }
}
