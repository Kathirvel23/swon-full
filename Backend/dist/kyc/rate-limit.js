var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError } from '../common/api-error.js';
export class FixedWindowLimiter {
    windowMs;
    windows = new Map();
    constructor(windowMs) {
        this.windowMs = windowMs;
    }
    allow(key, limit) {
        const now = Date.now();
        const current = this.windows.get(key);
        if (!current || current.resetAt <= now) {
            this.windows.set(key, { count: 1, resetAt: now + this.windowMs });
            return true;
        }
        if (current.count >= limit)
            return false;
        current.count += 1;
        return true;
    }
    reset() {
        this.windows.clear();
    }
}
let RateLimitService = class RateLimitService {
    enabled;
    windowSec;
    limits;
    trustProxy;
    limiter;
    constructor(config) {
        const rate = config.get('kyc.rate') ?? {};
        this.enabled = rate.enabled ?? true;
        this.windowSec = rate.windowSec ?? 60;
        this.limits = {
            create: rate.limits?.create ?? 10,
            ticket: rate.limits?.ticket ?? 20,
            upload: rate.limits?.upload ?? 30,
            submit: rate.limits?.submit ?? 10,
        };
        this.trustProxy = rate.trustProxy ?? false;
        this.limiter = new FixedWindowLimiter(this.windowSec * 1000);
    }
    clientKey(req) {
        let ip;
        if (this.trustProxy) {
            const forwarded = req.headers?.['x-forwarded-for'];
            ip = forwarded ? forwarded.split(',')[0].trim() : undefined;
        }
        return (ip ?? req.ip ?? 'unknown') || 'unknown';
    }
    check(action, key) {
        if (!this.enabled)
            return;
        const limit = this.limits[action] ?? 10;
        const allowed = this.limiter.allow(`${action}:${key}`, limit);
        if (!allowed) {
            throw new ApiError('RATE_LIMITED', 'Too many requests — please try again in a minute');
        }
    }
    reset() {
        this.limiter.reset();
    }
};
RateLimitService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], RateLimitService);
export { RateLimitService };
//# sourceMappingURL=rate-limit.js.map