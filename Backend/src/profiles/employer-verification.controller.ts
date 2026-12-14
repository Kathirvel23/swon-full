import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import {
  employerVerificationDecisionSchema,
  msmeSubmitSchema,
  type EmployerVerificationDecision,
  type MsmeSubmit,
} from '@workbridge/contracts';

import { authOf, Roles, type AuthenticatedRequest } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { EmployerVerificationService } from './employer-verification.service.js';

/**
 * /employer/verification (+ /admin/employer-verification) — the hirer's
 * verify-to-hire checks. KYC is the existing account-level /kyc machine; this
 * controller adds MSME and the combined verdict, plus the admin queue.
 */
@Controller('employer/verification')
export class EmployerVerificationController {
  constructor(private readonly verification: EmployerVerificationService) {}

  private requestId(req: AuthenticatedRequest): string | null {
    return (req as AuthenticatedRequest & { requestId?: string }).requestId ?? null;
  }

  @Get()
  @Roles('employer')
  async status(@Req() req: AuthenticatedRequest) {
    const auth = authOf(req);
    return { data: await this.verification.status(auth.accountIdBig) };
  }

  @Post('msme')
  @Roles('employer')
  async submitMsme(
    @ZodBody(msmeSubmitSchema) body: MsmeSubmit,
    @Req() req: AuthenticatedRequest,
  ) {
    const auth = authOf(req);
    return { data: await this.verification.submitMsme(auth.accountIdBig, body) };
  }
}

/** Admin review queue — the MSME twin of /admin/kyc. */
@Controller('admin/employer-verification')
export class AdminEmployerVerificationController {
  constructor(private readonly verification: EmployerVerificationService) {}

  private requestId(req: AuthenticatedRequest): string | null {
    return (req as AuthenticatedRequest & { requestId?: string }).requestId ?? null;
  }

  @Get()
  @Roles('admin')
  async queue() {
    return { data: await this.verification.adminQueue() };
  }

  @Post(':publicId/decision')
  @Roles('admin')
  async decide(
    @Param('publicId') publicId: string,
    @ZodBody(employerVerificationDecisionSchema) body: EmployerVerificationDecision,
    @Req() req: AuthenticatedRequest,
  ) {
    const auth = authOf(req);
    return {
      data: await this.verification.adminDecide(auth.accountIdBig, publicId, body, {
        ip: req.ip,
        requestId: this.requestId(req),
      }),
    };
  }
}
