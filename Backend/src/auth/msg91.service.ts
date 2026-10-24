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
