import { Body, Controller, Get, Post, Req } from '@nestjs/common';

import { Roles, authOf, type AuthenticatedRequest } from '../common/guards.js';
import { ReferralsService } from './referrals.service.js';

/**
 * Referral routes: the worker's own "Invite & earn" card and the one-time
 * claim of somebody else's code. Deliberately tiny — no admin surface yet;
 * reward payout rides the existing earnings channel later.
 */
@Controller('referrals')
export class ReferralsController {
  constructor(private readonly referrals: ReferralsService) {}

  @Get('me')
  @Roles('worker', 'employer')
  async me(@Req() req: AuthenticatedRequest) {
    return { data: await this.referrals.me(authOf(req).accountIdBig) };
  }

  @Post('claim')
  @Roles('worker', 'employer')
  async claim(@Req() req: AuthenticatedRequest, @Body() body: { code?: string }) {
    return { data: await this.referrals.claim(authOf(req).accountIdBig, body?.code ?? '') };
  }
}
