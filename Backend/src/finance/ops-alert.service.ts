import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM';

/**
 * Phase 3.2 — operator alerting with dedupe, cooldown and recovery.
 *
 * One OPEN row per dedupe key. A repeat raises `occurrences` and updates
 * `lastSeenAt` but does not re-notify (cooldown = the incident is already open).
 * When the condition disappears, the row is RESOLVED, which is itself the
 * recovery signal the dashboard shows.
 *
 * Delivery is deliberately pull-based: the alert row + an ERROR log line are the
 * signal, and the admin console reads `/admin/ops-alerts`. No email/SMS gateway is
 * assumed, and nothing here can repair a financial discrepancy.
 */
@Injectable()
export class OpsAlertService {
  private readonly logger = new Logger('OpsAlert');

  constructor(private readonly prisma: PrismaService) {}

  async raise(input: {
    code: string;
    dedupeKey: string;
    summary: string;
    severity?: AlertSeverity;
    payload?: Record<string, unknown>;
  }): Promise<{ notified: boolean; publicId: string }> {
    const severity = input.severity ?? 'HIGH';
    const existing = await this.prisma.opsAlert.findUnique({ where: { dedupeKey: input.dedupeKey } });

    if (!existing) {
      const created = await this.prisma.opsAlert.create({
        data: {
          dedupeKey: input.dedupeKey,
          code: input.code,
          severity,
          status: 'OPEN',
          summary: input.summary.slice(0, 255),
          payload: (input.payload ?? null) as never,
          notifiedAt: new Date(),
        },
        select: { publicId: true },
      });
      this.logger.error(`ALERT ${severity} ${input.code}: ${input.summary}`);
      return { notified: true, publicId: created.publicId };
    }

    if (existing.status === 'OPEN') {
      await this.prisma.opsAlert.update({
        where: { id: existing.id },
        data: {
          occurrences: { increment: 1 },
          lastSeenAt: new Date(),
          summary: input.summary.slice(0, 255),
          payload: (input.payload ?? existing.payload) as never,
        },
      });
      return { notified: false, publicId: existing.publicId };
    }

    // Re-opened after a recovery: this is a new incident and must page again.
    await this.prisma.opsAlert.update({
      where: { id: existing.id },
      data: {
        status: 'OPEN',
        severity,
        summary: input.summary.slice(0, 255),
        payload: (input.payload ?? null) as never,
        occurrences: 1,
        firstSeenAt: new Date(),
        lastSeenAt: new Date(),
        notifiedAt: new Date(),
        resolvedAt: null,
      },
    });
    this.logger.error(`ALERT re-opened ${input.code}: ${input.summary}`);
    return { notified: true, publicId: existing.publicId };
  }

  /**
   * Resolve every OPEN alert whose code is not in `activeCodes`. `codePrefix`
   * scopes the sweep so one subsystem never clears another's incidents.
   */
  async resolveClear(activeCodes: string[], codePrefix?: string): Promise<number> {
    const open = await this.prisma.opsAlert.findMany({
      where: { status: 'OPEN', ...(codePrefix ? { code: { startsWith: codePrefix } } : {}) },
      select: { id: true, code: true },
    });
    const stale = open.filter((a) => !activeCodes.includes(a.code));
    if (stale.length === 0) return 0;
    const { count } = await this.prisma.opsAlert.updateMany({
      where: { id: { in: stale.map((a) => a.id) } },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });
    this.logger.log(`resolved ${count} alert(s): ${stale.map((a) => a.code).join(', ')}`);
    return count;
  }

  async list(status?: string) {
    const rows = await this.prisma.opsAlert.findMany({
      where: status ? { status } : {},
      orderBy: [{ status: 'asc' }, { lastSeenAt: 'desc' }],
      take: 100,
    });
    return rows.map((row) => ({
      publicId: row.publicId,
      code: row.code,
      severity: row.severity,
      status: row.status,
      summary: row.summary,
      occurrences: row.occurrences,
      firstSeenAt: row.firstSeenAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
      resolvedAt: row.resolvedAt?.toISOString() ?? null,
      payload: row.payload,
    }));
  }
}
