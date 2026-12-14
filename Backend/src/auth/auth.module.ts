import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { JwtAuthGuard, RolesGuard } from '../common/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import {
  MSG91_VERIFIER,
  MSG91_WIDGET_OTP,
  Msg91WidgetOtpClient,
  Msg91WidgetVerifier,
} from './msg91.service.js';
import { OtpService } from './otp.service.js';
import { PrismaOtpStore, PrismaSessionStore } from './prisma-stores.js';
import {
  ChannelSmsAdapter,
  DevSmsAdapter,
  Msg91SmsAdapter,
  SMS_PORT,
  WhatsAppSmsAdapter,
} from './sms.service.js';
import { TokenService } from './token.service.js';

/**
 * Auth domain (H1). Services are constructed with injected stores so unit
 * tests substitute in-memory fakes; guards are registered app-wide here —
 * every route is authenticated unless marked @Public().
 */
@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: SMS_PORT,
      inject: [PrismaService, ConfigService],
      useFactory: (prisma: PrismaService, config: ConfigService) => {
        // `otp.sim` is the single switch: it is forced false whenever
        // NODE_ENV=production, so production can never fall back to the
        // dev adapter that logs codes and writes fake 'SENT' rows.
        const sim = config.get<boolean>('otp.sim') === true;
        if (sim) return new DevSmsAdapter(prisma);
        const sms = new Msg91SmsAdapter(prisma, {
          authkey: config.get<string>('msg91.authkey') ?? '',
          templateId: config.get<string>('msg91.otpTemplateId') ?? '',
          useDefaultTemplate: config.get<boolean>('msg91.useDefaultTemplate') === true,
          widgetId: config.get<string>('msg91.widgetId') ?? '',
          widgetToken: config.get<string>('msg91.widgetToken') ?? '',
          widgetBaseUrl: config.get<string>('msg91.widgetBaseUrl') ?? undefined,
          baseUrl: config.get<string>('msg91.smsBaseUrl') ?? 'https://control.msg91.com/api/v5',
          timeoutMs: 10_000,
        });
        // The admin console asks for channel:'whatsapp'; every other caller
        // keeps SMS. WhatsApp needs its own approved template — until
        // MSG91_WA_NUMBER / MSG91_WA_TEMPLATE are set, that channel answers an
        // honest SERVICE_UNAVAILABLE instead of silently falling back.
        const whatsapp = new WhatsAppSmsAdapter(prisma, {
          authkey: config.get<string>('msg91.authkey') ?? '',
          number: config.get<string>('msg91.whatsappNumber') ?? '',
          template: config.get<string>('msg91.whatsappTemplate') ?? '',
          lang: config.get<string>('msg91.whatsappLang') ?? 'en',
          namespace: config.get<string>('msg91.whatsappNamespace') ?? '',
          baseUrl: config.get<string>('msg91.whatsappBaseUrl') ?? 'https://control.msg91.com/api/v5',
          timeoutMs: 10_000,
        });
        return new ChannelSmsAdapter(sms, whatsapp);
      },
    },
    {
      // MSG91 widget access-token verifier — authkey stays server-side only.
      provide: MSG91_VERIFIER,
      useFactory: (config: ConfigService) =>
        new Msg91WidgetVerifier({
          authkey: config.get<string>('msg91.authkey') ?? '',
          baseUrl: config.get<string>('msg91.baseUrl') ?? 'https://api.msg91.com/api/v5/widget',
        }),
      inject: [ConfigService],
    },
    {
      // Server-side MSG91 widget OTP (WhatsApp) for the admin console: send +
      // verify through the same widget the mobile app uses.
      provide: MSG91_WIDGET_OTP,
      useFactory: (config: ConfigService) =>
        new Msg91WidgetOtpClient({
          authkey: config.get<string>('msg91.authkey') ?? '',
          widgetId: config.get<string>('msg91.widgetId') ?? '',
          tokenAuth: config.get<string>('msg91.widgetToken') ?? '',
          baseUrl:
            config.get<string>('msg91.widgetBaseUrl') ?? 'https://control.msg91.com/api/v5/widget',
          origin: config.get<string>('admin.consoleOrigin') ?? 'https://admin.swon.in',
          timeoutMs: 10_000,
        }),
      inject: [ConfigService],
    },
    {
      provide: OtpService,
      useFactory: (prisma: PrismaService, config: ConfigService) =>
        new OtpService(new PrismaOtpStore(prisma), {
          cooldownSec: config.get<number>('otp.cooldownSec') ?? 60,
          ttlSec: config.get<number>('otp.ttlSec') ?? 120,
          maxAttempts: config.get<number>('otp.maxAttempts') ?? 5,
          length: config.get<number>('otp.length') ?? 6,
          sim: config.get<boolean>('otp.sim') ?? false,
          hashSecret: config.get<string>('auth.accessSecret') ?? '',
        }),
      inject: [PrismaService, ConfigService],
    },
    {
      provide: TokenService,
      useFactory: (prisma: PrismaService, config: ConfigService) =>
        new TokenService(new PrismaSessionStore(prisma), {
          accessSecret: config.get<string>('auth.accessSecret') ?? '',
          accessTtlSec: config.get<number>('auth.accessTtlSec') ?? 900,
          refreshTtlDays: config.get<number>('auth.refreshTtlDays') ?? 30,
        }),
      inject: [PrismaService, ConfigService],
    },
    AuthService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
