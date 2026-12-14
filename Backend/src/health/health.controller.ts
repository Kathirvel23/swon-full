import { Controller, Get, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';

import { Public } from '../common/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface HealthBody {
  data: {
    status: 'ok' | 'degraded';
    service: string;
    timestamp: string;
    db: 'up' | 'down';
    dbLatencyMs: number | null;
    uptimeSec: number;
    /**
     * What the server can actually do with money right now. The app must read
     * this instead of deciding from its own build mode: a Play build used to
     * hide every payment screen even when the API could have taken payment.
     */
    capabilities: {
      paymentsLive: boolean;
      payoutsLive: boolean;
      paymentProvider: string;
    };
  };
}

/** A health probe must answer quickly; the DB pool can hang for its own timeout. */
const DB_PROBE_TIMEOUT_MS = 3000;

/**
 * GET /api/v1/health — public, unauthenticated liveness + readiness (§26).
 * Response uses the success envelope { data } (§14). The mobile dev hub
 * calls exactly this endpoint to prove client → API connectivity.
 *
 * The probe verifies the DATABASE, not just that the process is alive. A
 * static "ok" is a false green: on 2026-10-27 a MySQL restart left the app's
 * connection pool empty (active=0 idle=0), every database request returned
 * 500, and this endpoint still reported 200 — so no watchdog could ever have
 * fired. Answer 503 while the database is unreachable, and include the
 * measured latency so an alert can tell "up but slow" from "down".
 */
/** Health probes are unauthenticated and hit by monitors: never rate limited. */
@SkipThrottle()
@Controller()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get('health')
  async getHealth(@Res({ passthrough: true }) res: Response): Promise<HealthBody> {
    const startedAt = Date.now();
    const dbUp = await this.isDatabaseReachable();
    const dbLatencyMs = dbUp ? Date.now() - startedAt : null;

    // 503 is what an uptime monitor and the watchdog act on. The envelope
    // keeps its shape so existing clients are unaffected.
    res.status(dbUp ? 200 : 503);

    // Capabilities: provider 'disabled' means no money can move, whatever the
    // client thinks. Payouts additionally need PAYOUTS_ENABLED.
    const provider = this.config.get<string>('payments.provider') ?? 'disabled';
    const paymentsLive = provider !== 'disabled';
    const payoutsLive = paymentsLive && this.config.get<boolean>('payments.payoutsEnabled') === true;

    return {
      data: {
        status: dbUp ? 'ok' : 'degraded',
        service: 'workbridge-api',
        timestamp: new Date().toISOString(),
        db: dbUp ? 'up' : 'down',
        dbLatencyMs,
        uptimeSec: Math.round(process.uptime()),
        capabilities: { paymentsLive, payoutsLive, paymentProvider: provider },
      },
    };
  }

  private async isDatabaseReachable(): Promise<boolean> {
    const probe = this.prisma.$queryRaw`SELECT 1` as Promise<unknown>;
    // A timed-out probe may still settle later; never leave it unhandled.
    probe.catch(() => undefined);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('database health probe timed out')), DB_PROBE_TIMEOUT_MS);
    });

    try {
      await Promise.race([probe, timeout]);
      return true;
    } catch {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
