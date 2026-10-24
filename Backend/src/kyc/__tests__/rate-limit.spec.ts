import { describe, expect, it } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import { FixedWindowLimiter, RateLimitService } from '../rate-limit.js';

/** Minimal ConfigService look-alike returning a tight-limit kyc.rate block. */
function cfg(overrides: Record<string, unknown> = {}) {
  return {
    get: () => ({
      enabled: true,
      windowSec: 60,
      limits: { create: 3, ticket: 5, upload: 3, submit: 2 },
      trustProxy: false,
      ...overrides,
    }),
  };
}

describe('FixedWindowLimiter — window enforcement', () => {
  it('allows up to the limit and denies beyond it in the same window', () => {
    const limiter = new FixedWindowLimiter(60_000);
    const key = 'ip:1';
    expect(limiter.allow(key, 3)).toBe(true);
    expect(limiter.allow(key, 3)).toBe(true);
    expect(limiter.allow(key, 3)).toBe(true);
    expect(limiter.allow(key, 3)).toBe(false); // exceeded
    // a different key is independent
    expect(limiter.allow('ip:2', 3)).toBe(true);
  });

  it('reset() clears a window so a legitimate retry passes', () => {
    const limiter = new FixedWindowLimiter(60_000);
    const key = 'upload:ip:1';
    limiter.allow(key, 3);
    limiter.allow(key, 3);
    limiter.allow(key, 3);
    expect(limiter.allow(key, 3)).toBe(false);
    limiter.reset();
    expect(limiter.allow(key, 3)).toBe(true); // retry after reset (new window)
  });
});

describe('RateLimitService — HTTP enforcement & legitimate retry', () => {
  it('throws RATE_LIMITED after the per-action limit, then succeeds after reset', () => {
    const service = new RateLimitService(cfg() as never);
    const key = '127.0.0.1';
    service.check('create', key);
    service.check('create', key);
    service.check('create', key);
    expect(() => service.check('create', key)).toThrowError(ApiError);
    try {
      service.check('create', key);
    } catch (e) {
      expect((e as ApiError).code).toBe('RATE_LIMITED');
    }
    // legitimate retry after a fresh window (reset) succeeds
    service.reset();
    service.check('create', key);
  });

  it('actions are limited independently (uploading several docs is not blocked by create)', () => {
    const service = new RateLimitService(cfg() as never);
    const key = '127.0.0.1';
    for (let i = 0; i < 3; i++) service.check('upload', key);
    // create limit is 3 and untouched by upload calls
    service.check('create', key);
    service.check('create', key);
    service.check('create', key);
    // but upload is now over its own limit
    expect(() => service.check('upload', key)).toThrowError(ApiError);
  });

  it('does nothing when rate limiting is disabled', () => {
    const service = new RateLimitService(cfg({ enabled: false }) as never);
    const key = '127.0.0.1';
    for (let i = 0; i < 100; i++) service.check('create', key); // never throws
  });
});