import { Body, Controller, Get, HttpCode, Param, Post, Query, Req } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { Roles, authOf, type AuthenticatedRequest } from '../common/guards.js';
import { AdjustmentService } from '../ledger/adjustment.service.js';
import { LedgerBackfillService } from '../ledger/ledger-backfill.service.js';
import { LedgerIntegrityService } from '../ledger/ledger-integrity.service.js';
import { LedgerService } from '../ledger/ledger.service.js';
import { SettlementService } from '../reconciliation/settlement.service.js';
import { FinancialPeriodService } from './financial-period.service.js';
import { OpsAlertService } from './ops-alert.service.js';

/**
 * Phase 2 admin surface: ledger explorer, integrity sweeps, historical backfill
 * and settlement reconciliation. Every route is admin-only and none of them can
 * move money — the worst a caller can do here is record a finding.
 */
@Controller('admin')
export class FinanceController {
  constructor(
    private readonly ledger: LedgerService,
    private readonly integrity: LedgerIntegrityService,
    private readonly backfill: LedgerBackfillService,
    private readonly settlements: SettlementService,
    private readonly adjustments: AdjustmentService,
    private readonly periods: FinancialPeriodService,
    private readonly alerts: OpsAlertService,
  ) {}

  // ------------------------------------------------------------------- ledger

  @Get('ledger')
  @Roles('admin')
  async listLedger(
    @Query('reference') reference?: string,
    @Query('eventType') eventType?: string,
    @Query('account') account?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.ledger.listEvents({
      reference,
      eventType,
      account,
      from: parseDate(from),
      to: parseDate(to),
      limit: Number(limit) || undefined,
      offset: Number(offset) || undefined,
    });
  }

  @Get('ledger/:publicId')
  @Roles('admin')
  async getLedgerEvent(@Param('publicId') publicId: string) {
    return { data: await this.ledger.getEvent(publicId) };
  }

  @Get('ledger-integrity/latest')
  @Roles('admin')
  async latestIntegrity() {
    return { data: await this.integrity.latest() };
  }

  /** Dry-run by default: a real sweep is an explicit `dryRun: false`. */
  @Post('ledger-integrity/check')
  @HttpCode(200)
  @Roles('admin')
  async runIntegrity(
    @Req() req: AuthenticatedRequest,
    @Body() body: { dryRun?: boolean; from?: string; to?: string } = {},
  ) {
    const auth = authOf(req);
    return {
      data: await this.integrity.run({
        dryRun: body.dryRun !== false,
        from: parseDate(body.from),
        to: parseDate(body.to),
        actorAccountId: auth.accountIdBig,
        source: 'CRON',
      }),
    };
  }

  /** Historical ledger backfill. Dry-run unless explicitly disabled. */
  @Post('ledger-backfill')
  @HttpCode(200)
  @Roles('admin')
  async runBackfill(@Body() body: { dryRun?: boolean; limit?: number } = {}) {
    return {
      data: await this.backfill.backfill({ dryRun: body.dryRun !== false, limit: body.limit }),
    };
  }

  // ----------------------------------------------------------- reconciliation

  @Post('reconciliation/imports')
  @HttpCode(201)
  @Roles('admin')
  async importSettlement(
    @Req() req: AuthenticatedRequest,
    @Body() body: { provider?: string; csv?: string; fileName?: string },
  ) {
    const auth = authOf(req);
    const provider = (body.provider ?? '').trim();
    const csv = body.csv ?? '';
    if (!provider) throw new ApiError('VALIDATION_FAILED', 'provider is required');
    if (csv.length < 20) throw new ApiError('VALIDATION_FAILED', 'csv payload is required');
    return {
      data: await this.settlements.importSettlement({
        provider,
        csv,
        fileName: body.fileName,
        actorAccountId: auth.accountIdBig,
      }),
    };
  }

  @Get('reconciliation/summary')
  @Roles('admin')
  async reconciliationSummary(@Query('from') from?: string, @Query('to') to?: string) {
    return { data: await this.settlements.summary({ from: parseDate(from), to: parseDate(to) }) };
  }

  @Get('reconciliation/items')
  @Roles('admin')
  async reconciliationItems(
    @Query('status') status?: string,
    @Query('batch') batch?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.settlements.listItems({
      status,
      batchPublicId: batch,
      limit: Number(limit) || undefined,
      offset: Number(offset) || undefined,
    });
  }

  @Get('reconciliation/items/:publicId')
  @Roles('admin')
  async reconciliationItem(@Param('publicId') publicId: string) {
    return { data: await this.settlements.getItem(publicId) };
  }

  @Post('reconciliation/items/:publicId/resolve')
  @HttpCode(200)
  @Roles('admin')
  async resolveItem(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { resolution?: string; note?: string },
  ) {
    const auth = authOf(req);
    return {
      data: await this.settlements.resolve(auth.accountIdBig, publicId, {
        resolution: body.resolution ?? '',
        note: body.note ?? '',
      }),
    };
  }

// ------------------------------------------------------- Phase 3: periods

  @Get('finance/overview')
  @Roles('admin')
  async overview(@Query('from') from?: string, @Query('to') to?: string) {
    return { data: await this.periods.overview({ from: parseDate(from), to: parseDate(to) }) };
  }

  @Get('periods')
  @Roles('admin')
  async listPeriods() {
    return { data: await this.periods.list() };
  }

  @Get('periods/:periodKey')
  @Roles('admin')
  async period(@Param('periodKey') periodKey: string, @Query('live') live?: string) {
    return { data: await this.periods.report(periodKey, { live: live === 'true' }) };
  }

  @Get('periods/:periodKey/export.csv')
  @Roles('admin')
  async periodCsv(@Param('periodKey') periodKey: string) {
    return this.periods.csv(periodKey);
  }

  @Post('periods/:periodKey/review')
  @HttpCode(200)
  @Roles('admin')
  async reviewPeriod(@Req() req: AuthenticatedRequest, @Param('periodKey') periodKey: string) {
    return { data: await this.periods.review(authOf(req).accountIdBig, periodKey) };
  }

  @Post('periods/:periodKey/close')
  @HttpCode(200)
  @Roles('admin')
  async closePeriod(@Req() req: AuthenticatedRequest, @Param('periodKey') periodKey: string) {
    return { data: await this.periods.close(authOf(req).accountIdBig, periodKey) };
  }

  // ---------------------------------------------------- Phase 3: adjustments

  @Get('adjustments')
  @Roles('admin')
  async listAdjustments(@Query('status') status?: string) {
    return { data: await this.adjustments.list(status) };
  }

  @Post('adjustments')
  @HttpCode(201)
  @Roles('admin')
  async requestAdjustment(
    @Req() req: AuthenticatedRequest,
    @Body()
    body: {
      type?: string;
      amountPaise?: string | number;
      referenceType?: string;
      referencePublicId?: string;
      reason?: string;
      idempotencyKey?: string;
    },
  ) {
    return {
      data: await this.adjustments.request(authOf(req).accountIdBig, {
        type: body.type ?? '',
        amountPaise: body.amountPaise ?? '0',
        referenceType: body.referenceType,
        referencePublicId: body.referencePublicId ?? '',
        reason: body.reason ?? '',
        idempotencyKey: body.idempotencyKey ?? '',
      }),
    };
  }

  @Post('adjustments/:publicId/approve')
  @HttpCode(200)
  @Roles('admin')
  async approveAdjustment(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { note?: string } = {},
  ) {
    return { data: await this.adjustments.approve(authOf(req).accountIdBig, publicId, body.note ?? '') };
  }

  @Post('adjustments/:publicId/reject')
  @HttpCode(200)
  @Roles('admin')
  async rejectAdjustment(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { note?: string } = {},
  ) {
    return { data: await this.adjustments.reject(authOf(req).accountIdBig, publicId, body.note ?? '') };
  }

  @Post('adjustments/:publicId/reverse')
  @HttpCode(200)
  @Roles('admin')
  async reverseAdjustment(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { reason?: string } = {},
  ) {
    return { data: await this.adjustments.reverse(authOf(req).accountIdBig, publicId, body.reason ?? '') };
  }

  // ---------------------------------------------------- Phase 3: ops alerts

  @Get('ops-alerts')
  @Roles('admin')
  async opsAlerts(@Query('status') status?: string) {
    return { data: await this.alerts.list(status) };
  }

  @Get('ledger-integrity/schedule')
  @Roles('admin')
  async schedule() {
    return {
      data: {
        mode: 'external',
        note: 'Run POST /admin/ledger-integrity/check { dryRun: false } from cron on the API host; the API process itself does not schedule it.',
        expectedCron: '15 2 * * * (IST)',
      },
    };
  }
}

function parseDate(raw?: string): Date | undefined {
  if (!raw) return undefined;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    // Silently dropping a bad filter would return unfiltered financial data.
    throw new ApiError('VALIDATION_FAILED', `Invalid date filter: ${raw}`);
  }
  return parsed;
}
