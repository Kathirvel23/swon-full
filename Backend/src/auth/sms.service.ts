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
export type SmsChannel = 'sms' | 'whatsapp';

export interface SmsPort {
  sendOtp(phone: string, code: string, channel?: SmsChannel): Promise<void>;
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

/** 8489357811 / +918489357811 / 0918489357811 → 918489357811 (WhatsApp wants the country code). */
const toMsisdn = (phone: string): string => {
  const mobile = phone.replace(/^\+/, '').replace(/^0+/, '');
  return mobile.startsWith('91') ? mobile : `91${mobile}`;
};

/**
 * WhatsApp OTP channel (MSG91 "send WhatsApp template" API).
 *
 * The admin console delivers its code on WhatsApp instead of SMS: the operator
 * reads WhatsApp, not the SMS inbox. MSG91 can only send APPROVED templates, so
 * this needs MSG91_WA_NUMBER (the registered sender), MSG91_WA_TEMPLATE (the
 * approved template name) and a template whose first body variable {{1}} is the
 * code; MSG91_WA_LANG defaults to en and MSG91_WA_NAMESPACE is optional.
 *
 * Fail-closed like the SMS adapter: without that configuration the request
 * errors with SERVICE_UNAVAILABLE rather than pretending a code was delivered.
 */
export class WhatsAppSmsAdapter implements SmsPort {
  private readonly logger = new Logger('SMS:WA');

  constructor(
    private readonly prisma: PrismaService,
    private readonly opts: {
      authkey: string;
      number: string;
      template: string;
      lang: string;
      namespace?: string;
      baseUrl: string;
      timeoutMs: number;
    },
  ) {}

  get configured(): boolean {
    return (
      this.opts.authkey.trim().length > 0 &&
      this.opts.number.trim().length > 0 &&
      this.opts.template.trim().length > 0
    );
  }

  async sendOtp(phone: string, code: string): Promise<void> {
    if (!this.configured) {
      throw new ApiError(
        'SERVICE_UNAVAILABLE',
        'WhatsApp login is not configured on this server (MSG91_WA_NUMBER / MSG91_WA_TEMPLATE missing)',
      );
    }

    const templateName = this.opts.template.trim();
    const template: Record<string, unknown> = {
      name: templateName,
      language: { code: this.opts.lang.trim() || 'en', policy: 'deterministic' },
      to_and_components: [
        {
          to: [toMsisdn(phone)],
          components: { body_1: { type: 'text', value: code } },
        },
      ],
    };
    if ((this.opts.namespace ?? '').trim().length > 0) {
      template.namespace = this.opts.namespace!.trim();
    }

    const body = JSON.stringify({
      integrated_number: this.opts.number.trim(),
      content_type: 'template',
      payload: { messaging_product: 'whatsapp', type: 'template', template },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
    let ok = false;
    let failure = '';
    try {
      const res = await fetch(`${this.opts.baseUrl}/whatsapp/whatsapp-outbound-message/bulk/`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authkey: this.opts.authkey.trim() },
        body,
        signal: controller.signal,
      });
      const text = (await res.text()).slice(0, 300);
      ok = res.ok && /"status"\s*:\s*"success"/i.test(text) && !/"hasError"\s*:\s*true/i.test(text);
      if (!ok) failure = `${res.status} ${text}`.trim();
    } catch (error) {
      failure = error instanceof Error ? error.message : 'network error';
    } finally {
      clearTimeout(timer);
    }

    await this.prisma.smsLog
      .create({
        data: {
          phoneHash: sha256Hex(phone),
          templateId: `WA:${templateName}`.slice(0, 64),
          purpose: 'LOGIN',
          providerRef: 'msg91-wa',
          status: ok ? 'SENT' : 'FAILED',
        },
      })
      .catch(() => undefined);

    if (ok) {
      this.logger.log(`OTP sent to ${maskPhone(phone)} via WhatsApp`);
      return;
    }

    this.logger.error(`MSG91 WhatsApp OTP failed for ${maskPhone(phone)}: ${failure}`);
    throw new ApiError('SERVICE_UNAVAILABLE', 'Could not send the WhatsApp code — try again in a moment');
  }
}

/**
 * Picks the channel per request: the admin console asks for `whatsapp`, every
 * other client keeps the existing SMS path. One adapter object, so auth logic
 * still talks to the single SMS_PORT.
 */
export class ChannelSmsAdapter implements SmsPort {
  constructor(
    private readonly sms: SmsPort,
    private readonly whatsapp: SmsPort,
  ) {}

  sendOtp(phone: string, code: string, channel: SmsChannel = 'sms'): Promise<void> {
    return channel === 'whatsapp' ? this.whatsapp.sendOtp(phone, code) : this.sms.sendOtp(phone, code);
  }
}
