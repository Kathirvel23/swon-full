import { Body, Controller, Get, Headers, Param, Post, Query, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import {
  approveEarningsSchema,
  markPaidSchema,
  paymentOrderCreateSchema,
} from '@workbridge/contracts';
import type {
  ApproveEarnings,
  MarkPaid,
  PaymentOrderCreate,
} from '@workbridge/contracts';

import { Public, Roles, authOf, type AuthenticatedRequest } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { PaymentsService } from './payments.service.js';
import { Phase1PaymentsService } from './phase1-payments.service.js';

/**
 * Earnings + Phase 1 collections/payouts.
 *
 * Legacy record-only settlement (POST /earnings/mark-paid) remains available
 * as MANUAL_SETTLEMENT. Every money write requires an Idempotency-Key and is
 * strictly employer-side; workers only read their own rows.
 */
@Controller()
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly phase1: Phase1PaymentsService,
  ) {}

  // ---------------------------------------------------------------- earnings
  @Get('earnings')
  @Roles('worker')
  my(@Req() req: AuthenticatedRequest, @Query() query: { cursor?: string; limit?: string; status?: string }) {
    return this.payments.myEarnings(authOf(req).accountIdBig, {
      cursor: query.cursor,
      limit: Math.min(Math.max(Number(query.limit) || 20, 1), 50),
      status: query.status,
    });
  }

  @Get('jobs/:publicId/earnings')
  @Roles('employer')
  forJob(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string, @Query() query: { cursor?: string; limit?: string; status?: string }) {
    return this.payments.jobEarnings(authOf(req).accountIdBig, publicId, {
      cursor: query.cursor,
      limit: Math.min(Math.max(Number(query.limit) || 20, 1), 50),
      status: query.status,
    });
  }

  @Post('earnings/approve')
  @Roles('employer')
  async approve(@Req() req: AuthenticatedRequest, @ZodBody(approveEarningsSchema) body: ApproveEarnings, @Headers('idempotency-key') key?: string) {
    return { data: await this.payments.approve(authOf(req).accountIdBig, body, key) };
  }

  @Post('earnings/mark-paid')
  @Roles('employer')
  async paid(@Req() req: AuthenticatedRequest, @ZodBody(markPaidSchema) body: MarkPaid, @Headers('idempotency-key') key?: string) {
    return { data: await this.payments.markPaid(authOf(req).accountIdBig, body, key) };
  }

  // -------------------------------------------------------- Phase 1 collection
  @Get('payments/orders/preview')
  @Roles('employer')
  async preview(
    @Req() req: AuthenticatedRequest,
    @Query('jobPublicId') jobPublicId?: string,
  ) {
    if (!jobPublicId) {
      return { error: { code: 'VALIDATION_FAILED', message: 'jobPublicId is required' } };
    }
    return { data: await this.phase1.previewCollection(authOf(req).accountIdBig, jobPublicId) };
  }

  @Post('payments/orders')
  @Roles('employer')
  async createOrder(
    @Req() req: AuthenticatedRequest,
    @ZodBody(paymentOrderCreateSchema) body: PaymentOrderCreate,
    @Headers('idempotency-key') key?: string,
  ) {
    return { data: await this.phase1.createCollection(authOf(req).accountIdBig, body, key) };
  }

  @Get('payments/orders/:publicId')
  @Roles('employer')
  async order(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.phase1.employerOrder(authOf(req).accountIdBig, publicId) };
  }

  /**
   * Phase 1 simulated checkout trigger. Mock-only: it creates a provider-signed
   * event which is then applied by the same verified webhook path. The client
   * never supplies a success flag or an amount.
   */
  @Post('payments/orders/:publicId/mock-confirm')
  @Roles('employer')
  async mockConfirm(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.phase1.mockConfirm(authOf(req).accountIdBig, publicId) };
  }

  // -------------------------------------------------------------- worker view
  @Get('payments/payouts')
  @Roles('worker')
  async payouts(@Req() req: AuthenticatedRequest, @Query('status') status?: string) {
    return { data: await this.phase1.myPayouts(authOf(req).accountIdBig, status) };
  }

  // ----------------------------------------------------------------- webhook
  /**
   * Provider-neutral callback. Public (no user JWT) but authenticity is proven
   * by the adapter's signature verification; duplicates are deduped by
   * (provider, eventId). Phase 2 registers the real provider path here.
   */
  @Public()
  @Post('payments/webhook/:provider')
  async webhook(
    @Param('provider') provider: string,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Req() req: RawBodyRequest<Request>,
    @Body() body: unknown,
  ) {
    // The signature covers the bytes on the wire: prefer the raw buffer and
    // fall back to the parsed body only when a raw one is unavailable (tests).
    const raw = req.rawBody ? req.rawBody.toString('utf8') : body;
    return this.phase1.applyWebhookEvent(provider, headers, raw);
  }
}
