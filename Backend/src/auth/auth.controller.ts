import { Controller, Delete, Get, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  logoutInputSchema,
  msg91VerifyInputSchema,
  otpRequestInputSchema,
  otpVerifyOutputSchema,
  otpVerifyInputSchema,
  publicIdSchema,
  refreshInputSchema,
} from '@workbridge/contracts';
import type { Request } from 'express';
import { z } from 'zod';

import { ApiError } from '../common/api-error.js';
import { authOf, Public, type AuthenticatedRequest } from '../common/guards.js';
import { ZodBody, ZodParams } from '../common/zod.js';
import { AuthService } from './auth.service.js';

const publicIdParamSchema = z.object({ publicId: publicIdSchema });
const adminLoginInputSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(200),
});

/**
 * /auth (§14 row 1): phone-first OTP login, rotating refresh, session list.
 * Every response uses the { data } success envelope; errors flow through the
 * shared filter as { error: { code, ... } } (§24).
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('otp/request')
  async requestOtp(
    @ZodBody(otpRequestInputSchema) body: { phone: string; channel?: 'sms' | 'whatsapp' },
    @Req() req: Request,
  ): Promise<{ data: Record<string, unknown> }> {
    const out = await this.auth.requestOtp(body.phone, {
      ip: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    }, body.channel ?? 'sms');
    // devCode exists only in OTP_SIM mode; strip unless sim is actually on
    const sim = this.config.get<boolean>('otp.sim') === true;
    const data: Record<string, unknown> = sim ? out : { ...out, devCode: undefined };
    if (!sim) delete data.devCode;
    return { data };
  }

  @Public()
  @Post('admin/console-login')
  async consoleLogin(
    @Req() req: Request,
  ): Promise<{ data: Record<string, unknown> }> {
    // The browser never sends this header — nginx adds it after basic auth.
    const secret = req.headers['x-console-secret'];
    // Custom header = CSRF guard: a cross-site form post cannot set it.
    if (req.headers['x-requested-with'] !== 'swon-admin') {
      throw new ApiError('UNAUTHENTICATED', 'Console sign-in is not allowed from this entry point');
    }
    const out = await this.auth.consoleLogin(
      typeof secret === 'string' ? secret : null,
      {
        ip: req.ip ?? null,
        userAgent: req.headers['user-agent'] ?? null,
        requestId: (req as Request & { requestId?: string }).requestId ?? null,
      },
    );
    return { data: out };
  }

  /** Admin console username + password sign-in (admin.swon.in) — replaces OTP here. */
  @Public()
  @Post('admin/login')
  async adminLogin(
    @ZodBody(adminLoginInputSchema) body: { username: string; password: string },
    @Req() req: Request,
  ): Promise<{ data: Record<string, unknown> }> {
    const out = await this.auth.adminLogin(body.username, body.password, {
      ip: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
      requestId: (req as Request & { requestId?: string }).requestId ?? null,
    });
    return { data: otpVerifyOutputSchema.parse(out) };
  }

  @Public()
  @Post('otp/verify')
  async verifyOtp(
    @ZodBody(otpVerifyInputSchema) body: { challengeId: string; code: string },
    @Req() req: Request,
  ) {
    const out = await this.auth.verifyOtp(body.challengeId, body.code, {
      ip: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
      requestId: (req as Request & { requestId?: string }).requestId ?? null,
    });
    // validate our own output against the contract before it reaches a client
    return { data: otpVerifyOutputSchema.parse(out) };
  }

  /**
   * MSG91 OTP Widget login (SecureOTPWidgetT6UF). The app verified the OTP via
   * the MSG91 SDK and sends the widget access-token here; the server validates
   * it with MSG91 (Authkey, backend-only) and only then issues WorkBridge tokens.
   * Response shape is identical to otp/verify — the client stores the same pair.
   */
  @Public()
  @Post('msg91/verify')
  async verifyMsg91(
    @ZodBody(msg91VerifyInputSchema) body: { accessToken: string },
    @Req() req: Request,
  ) {
    const out = await this.auth.verifyMsg91(body.accessToken, {
      ip: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
      requestId: (req as Request & { requestId?: string }).requestId ?? null,
    });
    return { data: otpVerifyOutputSchema.parse(out) };
  }

  @Public()
  @Post('refresh')
  async refresh(
    @ZodBody(refreshInputSchema) body: { refreshToken: string },
    @Req() req: Request,
  ) {
    const out = await this.auth.refresh(body.refreshToken, {
      ip: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    });
    return { data: out };
  }

  @Post('logout')
  async logout(
    @ZodBody(logoutInputSchema) body: { refreshToken?: string; allDevices?: boolean },
    @Req() req: AuthenticatedRequest,
  ) {
    const auth = authOf(req);
    return { data: await this.auth.logout(body, auth) };
  }

  @Get('sessions')
  async listSessions(@Req() req: AuthenticatedRequest) {
    const auth = authOf(req);
    return { data: { sessions: await this.auth.listSessions(auth.accountId, auth.sessionId) } };
  }

  @Delete('sessions/:publicId')
  async revokeSession(
    @ZodParams(publicIdParamSchema) params: { publicId: string },
    @Req() req: AuthenticatedRequest,
  ) {
    const auth = authOf(req);
    return { data: await this.auth.revokeSession(auth.accountId, params.publicId) };
  }
}
