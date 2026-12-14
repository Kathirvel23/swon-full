import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Phase 3.1 — single-flight guard for operational jobs.
 *
 * The repository has no in-process scheduler, so the integrity sweep is driven by
 * cron hitting an admin route. Two cron firings (or a manual run during a cron
 * run) must not overlap: a unique row is the lock, and a stale lock from a
 * crashed process is reclaimed after `staleMs`.
 */
@Injectable()
export class RunLockService {
  private readonly logger = new Logger('RunLock');

  constructor(private readonly prisma: PrismaService) {}

  async acquire(name: string, holder: string, staleMs = 30 * 60_000): Promise<boolean> {
    try {
      await this.prisma.opsRunLock.create({ data: { name, lockedAt: new Date(), holder } });
      return true;
    } catch (e) {
      if ((e as { code?: string }).code !== 'P2002') throw e;
      const existing = await this.prisma.opsRunLock.findUnique({ where: { name } });
      if (existing && Date.now() - existing.lockedAt.getTime() > staleMs) {
        // Reclaim only the exact stale row we observed.
        const { count } = await this.prisma.opsRunLock.deleteMany({
          where: { name, lockedAt: existing.lockedAt },
        });
        if (count === 1) {
          this.logger.warn(`reclaimed stale lock ${name} held by ${existing.holder ?? 'unknown'}`);
          return this.acquire(name, holder, staleMs);
        }
      }
      this.logger.warn(`lock ${name} is held${existing?.holder ? ` by ${existing.holder}` : ''} — skipping`);
      return false;
    }
  }

  async release(name: string): Promise<void> {
    await this.prisma.opsRunLock.deleteMany({ where: { name } });
  }
}
