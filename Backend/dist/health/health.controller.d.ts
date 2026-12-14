import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
export interface HealthBody {
    data: {
        status: 'ok' | 'degraded';
        service: string;
        timestamp: string;
        db: 'up' | 'down';
        dbLatencyMs: number | null;
        uptimeSec: number;
        capabilities: {
            paymentsLive: boolean;
            payoutsLive: boolean;
            paymentProvider: string;
        };
    };
}
export declare class HealthController {
    private readonly prisma;
    private readonly config;
    constructor(prisma: PrismaService, config: ConfigService);
    getHealth(res: Response): Promise<HealthBody>;
    private isDatabaseReachable;
}
