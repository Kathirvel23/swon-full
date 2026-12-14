var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { maskPhone, sha256Hex } from '../common/crypto.js';
export const SMS_PORT = Symbol('SMS_PORT');
let DevSmsAdapter = class DevSmsAdapter {
    prisma;
    logger = new Logger('SMS:SIM');
    constructor(prisma) {
        this.prisma = prisma;
    }
    async sendOtp(phone, _code) {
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
};
DevSmsAdapter = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], DevSmsAdapter);
export { DevSmsAdapter };
export class Msg91SmsAdapter {
    prisma;
    opts;
    logger = new Logger('SMS:MSG91');
    constructor(prisma, opts) {
        this.prisma = prisma;
        this.opts = opts;
    }
    get configured() {
        const hasTemplate = this.opts.templateId.trim().length > 0;
        const hasWidget = (this.opts.widgetId ?? '').trim().length > 0 && (this.opts.widgetToken ?? '').trim().length > 0;
        return (this.opts.authkey.trim().length > 0 &&
            (hasTemplate || this.opts.useDefaultTemplate === true || hasWidget));
    }
    async sendOtp(phone, code) {
        if (!this.configured) {
            throw new ApiError('SERVICE_UNAVAILABLE', 'SMS login is not configured on this server (MSG91_OTP_TEMPLATE_ID or MSG91_USE_DEFAULT_TEMPLATE) — use the in-app OTP widget or configure the template');
        }
        const mobile = phone.replace(/^\+/, '').replace(/^0+/, '');
        const digits = mobile.startsWith('91') ? mobile : `91${mobile}`;
        const template = this.opts.templateId.trim();
        const widgetId = (this.opts.widgetId ?? '').trim();
        const widgetToken = (this.opts.widgetToken ?? '').trim();
        const useWidget = widgetId.length > 0 && widgetToken.length > 0;
        const url = useWidget
            ? `${(this.opts.widgetBaseUrl ?? 'https://control.msg91.com/api/v5/widget').replace(/\/+$/, '')}/sendOtp`
            : `${this.opts.baseUrl.replace(/\/+$/, '')}/otp` +
                (template.length > 0 ? `?template_id=${encodeURIComponent(template)}&` : '?') +
                `mobile=${encodeURIComponent(digits)}` +
                `&otp=${encodeURIComponent(code)}` +
                `&authkey=${encodeURIComponent(this.opts.authkey.trim())}`;
        const init = useWidget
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
            if (!ok)
                failure = `${res.status} ${body}`.trim();
        }
        catch (error) {
            failure = error instanceof Error ? error.message : 'network error';
        }
        finally {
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
//# sourceMappingURL=sms.service.js.map