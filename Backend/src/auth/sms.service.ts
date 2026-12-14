import { Injectable, Logger } from '@nestjs/common';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { maskPhone, sha256Hex } from '../common/crypto.js';

/**
 * SMS port (§22): auth depends on the interface, not a vendor — the real
 * provider (MSG91/Exotel/Twilio — owner decision #11) plugs in here before
 * real-phone testing without touching auth logic.
 *
 * DevSmsAdapter = Wave 1 simulated channel: the code is logged to the backend
 * console (and returned in dev responses via OTP_SIM), every send is recorded
 * in sms_log with a hashed phone — never the raw number (DLT/cost audit rule).
 */
export interface SmsPort {
  sendOtp(phone: string, code: string): Promise<void>;
}

export const SMS_PORT = Symbol('SMS_PORT');

@Injectable()
export class DevSmsAdapter implements SmsPort {
  private readonly logger = new Logger('SMS:SIM');

  constructor(private readonly prisma: PrismaService) {}

  async sendOtp(phone: string, _code: string): Promise<void> {
    // Never log the raw code (§23) — masked phone only; OTP_SIM dev responses
    // are the sanctioned way the code surfaces outside a real vendor call.
    this.logger.log(`→ ${maskPhone(phone)} OTP sent (simulated — no vendor called)`);

    await this.prisma.smsLog.create({
      data: {
        phoneHash: sha256Hex(phone),
        templateId: 'OTP_LOGIN_V1',
        purpose: 'LOGIN',
        providerRef: 'sim',
        status: 'SENT',
      },
    });
  }
}

/**
 * Real SMS channel (MSG91 v5 OTP API), added 2026-10-30 for Play release.
 *
 * Both clients can mint a session without this adapter (the MSG91 *widget*
 * verifies client-side and the backend re-verifies the token at
 * `/auth/msg91/verify`), but the backend `/auth/otp/*` path is what the admin
 * console uses — and in production the sim adapter is forbidden, because a
 * response that carries the code is an account-takeover hole.
 *
 * Fail-closed rule: with no authkey or no DLT-approved template id, `sendOtp`
 * throws SERVICE_UNAVAILABLE *before* the challenge is useful, so the caller
 * gets an actionable error instead of an OTP that never arrives.
 *
 * The code is never logged (hashed phone mask only) and every attempt is
 * written to sms_log with `providerRef='msg91'` so delivery is auditable —
 * unlike the sim adapter, whose 'SENT' rows prove nothing.
 */
export class Msg91SmsAdapter implements SmsPort {
  private readonly logger = new Logger('SMS:MSG91');

  constructor(
    private readonly prisma: PrismaService,
    private readonly opts: {
      authkey: string;
      templateId: string;
      /**
       * When true, `/otp` is called without `template_id` and MSG91 uses the
       * account's default template. That default is the one route that does not
       * require our own DLT registration, so it unblocks login before the
       * branded template is approved. Explicit opt-in: a silent "sent" for an
       * SMS that never arrives is worse than a clear 503.
       */
      useDefaultTemplate?: boolean;
      /** MSG91 OTP widget (WhatsApp channel, same one the mobile app uses). */
      widgetId?: string;
      widgetToken?: string;
      widgetBaseUrl?: string;
      baseUrl: string;
      timeoutMs: number;
    },
  ) {}

  /** True only when the vendor is fully configured — callers can gate the route on it. */
  get configured(): boolean {
    const hasTemplate = this.opts.templateId.trim().length > 0;
    const hasWidget =
      (this.opts.widgetId ?? '').trim().length > 0 && (this.opts.widgetToken ?? '').trim().length > 0;
    return (
      this.opts.authkey.trim().length > 0 &&
      (hasTemplate || this.opts.useDefaultTemplate === true || hasWidget)
    );
  }

  async sendOtp(phone: string, code: string): Promise<void> {
    if (!this.configured) {
      throw new ApiError(
        'SERVICE_UNAVAILABLE',
        'SMS login is not configured on this server (MSG91_OTP_TEMPLATE_ID or MSG91_USE_DEFAULT_TEMPLATE) — use the in-app OTP widget or configure the template',
      );
    }

    const mobile = phone.replace(/^\+/, '').replace(/^0+/, '');
    const digits = mobile.startsWith('91') ? mobile : `91${mobile}`;
    const template = this.opts.templateId.trim();
    const widgetId = (this.opts.widgetId ?? '').trim();
    const widgetToken = (this.opts.widgetToken ?? '').trim();

    // WhatsApp route: the MSG91 OTP widget is the channel the mobile app uses
    // (widget default channel = WhatsApp). The SMS API on this account accepts
    // requests but never delivers, so prefer the widget whenever it is set.
    const useWidget = widgetId.length > 0 && widgetToken.length > 0;
    const url = useWidget
      ? `${(this.opts.widgetBaseUrl ?? 'https://control.msg91.com/api/v5/widget').replace(/\/+$/, '')}/sendOtp`
      : `${this.opts.baseUrl.replace(/\/+$/, '')}/otp` +
        (template.length > 0 ? `?template_id=${encodeURIComponent(template)}&` : '?') +
        `mobile=${encodeURIComponent(digits)}` +
        `&otp=${encodeURIComponent(code)}` +
        `&authkey=${encodeURIComponent(this.opts.authkey.trim())}`;
    const init: RequestInit = useWidget
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json', authkey: this.opts.authkey.trim() },
          body: JSON.stringify({ widgetId, identifier: digits, tokenAuth: widgetToken }),
        }
      : { method: 'POST' };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
    let ok = false;
    let failure = '';
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      const body = (await res.text()).slice(0, 300);
      ok = res.ok && /"type"\s*:\s*"success"/i.test(body);
      if (!ok) failure = `${res.status} ${body}`.trim();
    } catch (error) {
      failure = error instanceof Error ? error.message : 'network error';
    } finally {
      clearTimeout(timer);
    }

    await this.prisma.smsLog
      .create({
        data: {
          phoneHash: sha256Hex(phone),
          templateId: useWidget ? 'MSG91_WA_WIDGET' : template || 'MSG91_DEFAULT',
          purpose: 'LOGIN',
          providerRef: useWidget ? 'msg91-wa' : 'msg91',
          status: ok ? 'SENT' : 'FAILED',
        },
      })
      .catch(() => undefined);

    if (ok) {
      this.logger.log(`OTP sent to ${maskPhone(phone)} via MSG91`);
      return;
    }

    this.logger.error(`MSG91 OTP failed for ${maskPhone(phone)}: ${failure}`);
    throw new ApiError('SERVICE_UNAVAILABLE', 'Could not send the SMS code — try again in a moment');
  }
}
