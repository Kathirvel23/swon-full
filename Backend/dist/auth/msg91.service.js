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
export const MSG91_VERIFIER = Symbol('MSG91_VERIFIER');
let Msg91WidgetVerifier = class Msg91WidgetVerifier {
    opts;
    logger = new Logger('MSG91:Verify');
    constructor(opts) {
        this.opts = opts;
    }
    async verifyAccessToken(accessToken) {
        if (this.opts.authkey.length === 0) {
            throw new ApiError('SERVICE_UNAVAILABLE', 'MSG91 is not configured on the server');
        }
        let response;
        try {
            response = await fetch(`${this.opts.baseUrl}/verifyAccessToken`, {
                method: 'POST',
                headers: { authkey: this.opts.authkey, 'content-type': 'application/json' },
                body: JSON.stringify({ 'access-token': accessToken }),
            });
        }
        catch (error) {
            this.logger.error(`verifyAccessToken network failure: ${error.message}`);
            throw new ApiError('SERVICE_UNAVAILABLE', 'Could not reach the OTP provider — try again');
        }
        const body = await this.parseJson(response);
        const succeeded = response.ok &&
            body.type === 'success' &&
            typeof body.message === 'string' &&
            body.message.trim().length > 0;
        if (!succeeded) {
            this.logger.warn(`verifyAccessToken rejected (http ${response.status}, type=${body.type ?? 'unknown'}, code=${body.code ?? 'n/a'}, provider=${body.message ?? 'n/a'})`);
            throw new ApiError('MSG91_VERIFY_FAILED', 'OTP verification failed — please try again');
        }
        return { identifier: body.message.trim() };
    }
    async parseJson(response) {
        try {
            return (await response.json());
        }
        catch {
            return {};
        }
    }
};
Msg91WidgetVerifier = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [Object])
], Msg91WidgetVerifier);
export { Msg91WidgetVerifier };
export const MSG91_WIDGET_OTP = Symbol('MSG91_WIDGET_OTP');
let Msg91WidgetOtpClient = class Msg91WidgetOtpClient {
    opts;
    logger = new Logger('MSG91:WidgetOTP');
    constructor(opts) {
        this.opts = opts;
    }
    get configured() {
        return (this.opts.authkey.trim().length > 0 &&
            this.opts.widgetId.trim().length > 0 &&
            this.opts.tokenAuth.trim().length > 0);
    }
    async sendOtp(identifier) {
        const body = await this.call('/sendOtp', {
            widgetId: this.opts.widgetId.trim(),
            identifier,
            tokenAuth: this.opts.tokenAuth.trim(),
        });
        if (body.type !== 'success' || typeof body.message !== 'string' || body.message.trim().length === 0) {
            const text = body.message ?? `code ${body.code ?? 'unknown'}`;
            this.logger.error(`widget sendOtp failed: ${text}`);
            if (/web requests are not allowed/i.test(text) || /ipblocked|ip blocked/i.test(text)) {
                throw new ApiError('SERVICE_UNAVAILABLE', 'MSG91 is refusing this server: allow the server IP for the authkey and enable Web for widget SecureOTPWidgetT6UF (domain admin.swon.in) in the MSG91 dashboard, then retry — or use console sign-in.');
            }
            throw new ApiError('SERVICE_UNAVAILABLE', 'Could not send the WhatsApp code — try again in a moment');
        }
        return body.message.trim();
    }
    async verifyOtp(identifier, otp, reqId) {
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
    async call(path, payload) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
        try {
            const res = await fetch(`${this.opts.baseUrl.replace(/\/+$/, '')}${path}`, {
                method: 'POST',
                headers: {
                    authkey: this.opts.authkey.trim(),
                    'content-type': 'application/json',
                    origin: this.opts.origin,
                    referer: `${this.opts.origin}/`,
                },
                body: JSON.stringify(payload),
                signal: controller.signal,
            });
            return (await res.json().catch(() => ({})));
        }
        catch (error) {
            this.logger.error(`widget ${path} network failure: ${error.message}`);
            throw new ApiError('SERVICE_UNAVAILABLE', 'Could not reach the OTP provider — try again');
        }
        finally {
            clearTimeout(timer);
        }
    }
};
Msg91WidgetOtpClient = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [Object])
], Msg91WidgetOtpClient);
export { Msg91WidgetOtpClient };
//# sourceMappingURL=msg91.service.js.map