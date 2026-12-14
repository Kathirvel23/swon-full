import { Body, Controller, Delete, Get, Param, Post, Req } from '@nestjs/common';

import { Roles, authOf, type AuthenticatedRequest } from '../common/guards.js';
import { ManagerService } from './manager.service.js';

/**
 * Manager invites (employer side) and "which jobs may I open?" (manager side).
 * Roster, approval and proof photos stay on the attendance routes — the same
 * actions, scoped per job by `job_manager`. Envelope convention: { data }.
 */
@Controller('manager')
export class ManagerController {
  constructor(private readonly managers: ManagerService) {}

  @Post('invites')
  @Roles('employer', 'admin')
  async invite(
    @Req() req: AuthenticatedRequest,
    @Body() body: { jobPublicId: string; phone: string; name: string },
  ) {
    return { data: await this.managers.invite(authOf(req).accountIdBig, body.jobPublicId, body) };
  }

  /** Safe for any logged-in account: a normal employer simply gets an empty list. */
  @Get('my-jobs')
  async mine(@Req() req: AuthenticatedRequest) {
    return { data: await this.managers.mine(authOf(req).accountIdBig) };
  }

  @Delete('invites/:publicId')
  @Roles('employer', 'admin')
  async revoke(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string) {
    return { data: await this.managers.revoke(authOf(req).accountIdBig, publicId) };
  }
}
