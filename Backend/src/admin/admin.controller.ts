import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, Req } from '@nestjs/common';

import { Roles, authOf, type AuthenticatedRequest } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { roleChangeDecisionSchema, type RoleChangeDecisionInput } from '@workbridge/contracts';
import { AdminService, type SanctionInput } from './admin.service.js';

/**
 * Admin oversight routes (all admin-role): dashboard stats, audit trail,
 * account search + sanctions, jobs moderation, payments oversight,
 * platform_config. Envelope convention: { data }.
 */
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  private caller(req: AuthenticatedRequest) {
    const auth = authOf(req);
    return { accountId: auth.accountIdBig, role: auth.role };
  }

  @Get('stats')
  @Roles('admin')
  async stats() {
    return { data: await this.admin.stats() };
  }

  @Get('audit')
  @Roles('admin')
  async audit(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('entityPublicId') entityPublicId?: string,
  ) {
    return this.admin.auditList({ limit, offset, action, entityType, entityPublicId }); // already { data, meta }
  }

  @Get('accounts')
  @Roles('admin')
  async accounts(@Query('query') query?: string, @Query('status') status?: string, @Query('role') role?: string) {
    return { data: await this.admin.searchAccounts(query, status, role) };
  }

  /** Must stay above `accounts/:publicId` or the param route would swallow it. */
  @Get('accounts/export')
  @Roles('admin')
  async exportAccounts(@Query('query') query?: string, @Query('status') status?: string, @Query('role') role?: string) {
    return { data: await this.admin.exportAccountsCsv(query, status, role) };
  }

  @Post('accounts/bulk-delete')
  @HttpCode(200)
  @Roles('admin')
  async bulkDelete(@Req() req: AuthenticatedRequest, @Body() body: { publicIds?: unknown }) {
    return { data: await this.admin.bulkDeleteAccounts(this.caller(req), body?.publicIds) };
  }

  @Get('analytics/overview')
  @Roles('admin')
  async analytics(@Query('days') days?: string) {
    return { data: await this.admin.analyticsOverview(days) };
  }

  @Get('trust/signals')
  @Roles('admin')
  async trustSignals() {
    return { data: await this.admin.trustSignals() };
  }

  @Post('trust/dismiss')
  @HttpCode(200)
  @Roles('admin')
  async dismissSignal(
    @Req() req: AuthenticatedRequest,
    @Body() body: { kind?: string; publicId?: string; note?: string },
  ) {
    return { data: await this.admin.dismissSignal(this.caller(req), { kind: body?.kind ?? '', publicId: body?.publicId ?? '', note: body?.note }) };
  }

  @Post('notifications/broadcast/preview')
  @HttpCode(200)
  @Roles('admin')
  async broadcastPreview(@Body() body: { audience?: string; city?: string; role?: string }) {
    return { data: await this.admin.broadcastPreview(body ?? {}) };
  }

  @Post('notifications/broadcast')
  @HttpCode(200)
  @Roles('admin')
  async broadcast(@Req() req: AuthenticatedRequest, @Body() body: Record<string, unknown>) {
    return { data: await this.admin.broadcast(this.caller(req), (body ?? {}) as never) };
  }

  @Get('accounts/:publicId')
  @Roles('admin')
  async accountDetail(@Param('publicId') publicId: string) {
    return { data: await this.admin.accountDetail(publicId) };
  }

  @Post('accounts/:publicId/sanctions')
  @Roles('admin')
  async sanction(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: SanctionInput,
  ) {
    return { data: await this.admin.sanction(this.caller(req), publicId, body) };
  }

  @Delete('accounts/:publicId')
  @Roles('admin')
  async deleteAccount(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.admin.resetAccount(this.caller(req), publicId) };
  }

  @Get('jobs')
  @Roles('admin')
  async jobs(@Query('status') status?: string, @Query('hidden') hidden?: string, @Query('query') query?: string) {
    return { data: await this.admin.jobsList({ status, hidden, query }) };
  }

  @Post('jobs/:publicId/hide')
  @HttpCode(200)
  @Roles('admin')
  async hide(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { reason?: string },
  ) {
    return { data: await this.admin.hideJob(this.caller(req), publicId, body.reason ?? '') };
  }

  @Post('jobs/:publicId/restore')
  @HttpCode(200)
  @Roles('admin')
  async restore(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.admin.restoreJob(this.caller(req), publicId) };
  }

  @Get('payments/overview')
  @Roles('admin')
  async payments() {
    return { data: await this.admin.paymentsOverview() };
  }

  @Post('payments/earnings/:publicId/release-hold')
  @HttpCode(200)
  @Roles('admin')
  async releaseHold(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { reason?: string },
  ) {
    return { data: await this.admin.releaseHold(this.caller(req), publicId, body.reason ?? '') };
  }

  @Get('config')
  @Roles('admin')
  async config() {
    return { data: await this.admin.configList() };
  }

  // ------------------------------------------------- Phase 1 payment oversight
  @Get('payments/orders')
  @Roles('admin')
  async paymentOrders(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: string,
    @Query('jobPublicId') jobPublicId?: string,
    @Query('reference') reference?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.admin.paymentsOrders({
      limit: Number(limit) || undefined,
      offset: Number(offset) || undefined,
      status,
      jobPublicId,
      reference,
      from,
      to,
    });
  }

  @Get('payments/orders/:publicId')
  @Roles('admin')
  async paymentOrder(@Param('publicId') publicId: string) {
    return { data: await this.admin.paymentOrderDetail(publicId) };
  }

  @Post('payments/orders/:publicId/refund')
  @HttpCode(201)
  @Roles('admin')
  async refundOrder(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { reason?: string },
  ) {
    return { data: await this.admin.refundOrder(this.caller(req), publicId, body.reason ?? '') };
  }

  @Get('payments/payouts')
  @Roles('admin')
  async paymentPayouts(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: string,
    @Query('jobPublicId') jobPublicId?: string,
  ) {
    return this.admin.paymentsPayouts({
      limit: Number(limit) || undefined,
      offset: Number(offset) || undefined,
      status,
      jobPublicId,
    });
  }

  @Post('payments/payouts/:publicId/retry')
  @HttpCode(201)
  @Roles('admin')
  async retryPayout(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.admin.retryPayout(this.caller(req), publicId) };
  }

  @Post('payments/payouts/:publicId/fail')
  @HttpCode(201)
  @Roles('admin')
  async failPayout(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { reason?: string },
  ) {
    return { data: await this.admin.forceFailPayout(this.caller(req), publicId, body.reason ?? '') };
  }

  @Post('payments/payouts/:publicId/reverse')
  @HttpCode(200)
  @Roles('admin')
  async reversePayout(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { reason?: string },
  ) {
    return { data: await this.admin.reversePayout(this.caller(req), publicId, body.reason ?? '') };
  }

  // ---- P0-3 / P0-4: queue visibility and the stop-only payout switch --------

  @Get('payments/payout-jobs')
  @Roles('admin')
  async payoutJobs(@Query('status') status?: string, @Query('limit') limit?: string) {
    return this.admin.payoutJobs(status, Number(limit) || undefined);
  }

  /** Emergency stop. Admin can pause payouts; resuming returns to the env gate. */
  @Post('payments/payouts/pause')
  @HttpCode(200)
  @Roles('admin')
  async pausePayouts(@Req() req: AuthenticatedRequest, @Body() body: { paused?: boolean; reason?: string }) {
    return {
      data: await this.admin.setPayoutPause(this.caller(req), body.paused === true, body.reason ?? ''),
    };
  }

  /** Resolve an ambiguous provider outcome before any retry is allowed. */
  @Post('payments/payouts/:publicId/reconcile')
  @HttpCode(200)
  @Roles('admin')
  async reconcilePayout(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.admin.reconcilePayout(this.caller(req), publicId) };
  }

  /** P0-2: resolve an ambiguous refund; never issues a second refund. */
  @Post('payments/orders/:publicId/refund/reconcile')
  @HttpCode(200)
  @Roles('admin')
  async reconcileRefund(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.admin.reconcileRefundOrder(this.caller(req), publicId) };
  }

  @Put('config/:key')
  @Roles('admin')
  async configSet(
    @Req() req: AuthenticatedRequest,
    @Param('key') key: string,
    @Body() body: { value?: unknown },
  ) {
    return { data: await this.admin.configSet(this.caller(req), key, body.value) };
  }

  // -------------------------------------------- switch role (conversion)

  /** Pending switch-role requests — the "why" is the payload to judge. */
  @Get('role-changes')
  @Roles('admin')
  async roleChanges() {
    return { data: await this.admin.roleChangeQueue() };
  }

  /** Approve (flips account.role) or reject, with an optional note. */
  @Post('role-changes/:publicId/decide')
  @HttpCode(200)
  @Roles('admin')
  async decideRoleChange(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @ZodBody(roleChangeDecisionSchema) body: RoleChangeDecisionInput,
  ) {
    return { data: await this.admin.decideRoleChange(this.caller(req), publicId, body) };
  }
}
