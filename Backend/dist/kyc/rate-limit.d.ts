import { ConfigService } from '@nestjs/config';
export type KycRateAction = 'create' | 'ticket' | 'upload' | 'submit';
export declare class FixedWindowLimiter {
    private readonly windowMs;
    private readonly windows;
    constructor(windowMs: number);
    allow(key: string, limit: number): boolean;
    reset(): void;
}
export declare class RateLimitService {
    private readonly enabled;
    private readonly windowSec;
    private readonly limits;
    private readonly trustProxy;
    private readonly limiter;
    constructor(config: ConfigService);
    clientKey(req: {
        ip?: string;
        headers?: Record<string, unknown>;
    }): string;
    check(action: KycRateAction, key: string): void;
    reset(): void;
}
