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
//# sourceMappingURL=msg91.service.js.map