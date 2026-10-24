import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ApiError } from '../common/api-error.js';

export type KycRateAction = 'create' | 'ticket' | 'upload' | 'submit';

/**
 * Fixed-window, in-process rate limiter.
 *
 * Effective for SWON's deployed topology: a single Nest process (node
 * dist/main, systemd). If the API is ever scaled to multiple instances this
 * must move to a shared store (e.g. Redis) — do not silently treat per-process
 * windows as a fleet-wide guarantee in that topology.
 */
export class FixedWindowLimiter {
  private readonly windows = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly windowMs: number) {}

  /** Returns true when the request is within `limit` for this window. */
  allow(key: string, limit: number): boolean {
    const now = Date.now();
    const current = this.windows.get(key);
    if (!current || current.resetAt <= now) {
      this.windows.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (current.count >= limit) return false;
    current.count += 1;
    return true;
  }

  /** Test-only reset so suites can assert both sides of a limit cleanly. */
  reset(): void {
    this.windows.clear();
  }
}

@Injectable()
export class RateLimitService {
  private readonly enabled: boolean;
  private readonly windowSec: number;
  private readonly limits: Record<KycRateAction, number>;
  private readonly trustProxy: boolean;
  private readonly limiter: FixedWindowLimiter;

  constructor(config: ConfigService) {
    const rate = config.get<{
      enabled?: boolean;
      windowSec?: number;
      limits?: Record<KycRateAction, number>;
      trustProxy?: boolean;
    }>('kyc.rate') ?? {};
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

  /** Client key for limiting — honors a configured trust-proxy header. */
  clientKey(req: { ip?: string; headers?: Record<string, unknown> }): string {
    let ip: string | undefined;
    if (this.trustProxy) {
      const forwarded = req.headers?.['x-forwarded-for'] as string | undefined;
      ip = forwarded ? forwarded.split(',')[0].trim() : undefined;
    }
    return (ip ?? req.ip ?? 'unknown') || 'unknown';
  }

  /** Enforce the per-action window for a client; throws RATE_LIMITED when exceeded. */
  check(action: KycRateAction, key: string): void {
    if (!this.enabled) return;
    const limit = this.limits[action] ?? 10;
    const allowed = this.limiter.allow(`${action}:${key}`, limit);
    if (!allowed) {
      throw new ApiError('RATE_LIMITED', 'Too many requests — please try again in a minute');
    }
  }

  /** Test-only reset of per-process windows. */
  reset(): void {
    this.limiter.reset();
  }
}