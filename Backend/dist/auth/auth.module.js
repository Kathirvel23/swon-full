var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard, RolesGuard } from '../common/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { MSG91_VERIFIER, MSG91_WIDGET_OTP, Msg91WidgetOtpClient, Msg91WidgetVerifier, } from './msg91.service.js';
import { OtpService } from './otp.service.js';
import { PrismaOtpStore, PrismaSessionStore } from './prisma-stores.js';
import { ChannelSmsAdapter, DevSmsAdapter, Msg91SmsAdapter, SMS_PORT, WhatsAppSmsAdapter, } from './sms.service.js';
import { TokenService } from './token.service.js';
let AuthModule = class AuthModule {
};
AuthModule = __decorate([
    Module({
        controllers: [AuthController],
        providers: [
            {
                provide: SMS_PORT,
                inject: [PrismaService, ConfigService],
                useFactory: (prisma, config) => {
                    const sim = config.get('otp.sim') === true;
                    if (sim)
                        return new DevSmsAdapter(prisma);
                    const sms = new Msg91SmsAdapter(prisma, {
                        authkey: config.get('msg91.authkey') ?? '',
                        templateId: config.get('msg91.otpTemplateId') ?? '',
                        useDefaultTemplate: config.get('msg91.useDefaultTemplate') === true,
                        widgetId: config.get('msg91.widgetId') ?? '',
                        widgetToken: config.get('msg91.widgetToken') ?? '',
                        widgetBaseUrl: config.get('msg91.widgetBaseUrl') ?? undefined,
                        baseUrl: config.get('msg91.smsBaseUrl') ?? 'https://control.msg91.com/api/v5',
                        timeoutMs: 10_000,
                    });
                    const whatsapp = new WhatsAppSmsAdapter(prisma, {
                        authkey: config.get('msg91.authkey') ?? '',
                        number: config.get('msg91.whatsappNumber') ?? '',
                        template: config.get('msg91.whatsappTemplate') ?? '',
                        lang: config.get('msg91.whatsappLang') ?? 'en',
                        namespace: config.get('msg91.whatsappNamespace') ?? '',
                        baseUrl: config.get('msg91.whatsappBaseUrl') ?? 'https://control.msg91.com/api/v5',
                        timeoutMs: 10_000,
                    });
                    return new ChannelSmsAdapter(sms, whatsapp);
                },
            },
            {
                provide: MSG91_VERIFIER,
                useFactory: (config) => new Msg91WidgetVerifier({
                    authkey: config.get('msg91.authkey') ?? '',
                    baseUrl: config.get('msg91.baseUrl') ?? 'https://api.msg91.com/api/v5/widget',
                }),
                inject: [ConfigService],
            },
            {
                provide: MSG91_WIDGET_OTP,
                useFactory: (config) => new Msg91WidgetOtpClient({
                    authkey: config.get('msg91.authkey') ?? '',
                    widgetId: config.get('msg91.widgetId') ?? '',
                    tokenAuth: config.get('msg91.widgetToken') ?? '',
                    baseUrl: config.get('msg91.widgetBaseUrl') ?? 'https://control.msg91.com/api/v5/widget',
                    origin: config.get('admin.consoleOrigin') ?? 'https://admin.swon.in',
                    timeoutMs: 10_000,
                }),
                inject: [ConfigService],
            },
            {
                provide: OtpService,
                useFactory: (prisma, config) => new OtpService(new PrismaOtpStore(prisma), {
                    cooldownSec: config.get('otp.cooldownSec') ?? 60,
                    ttlSec: config.get('otp.ttlSec') ?? 120,
                    maxAttempts: config.get('otp.maxAttempts') ?? 5,
                    length: config.get('otp.length') ?? 6,
                    sim: config.get('otp.sim') ?? false,
                    hashSecret: config.get('auth.accessSecret') ?? '',
                }),
                inject: [PrismaService, ConfigService],
            },
            {
                provide: TokenService,
                useFactory: (prisma, config) => new TokenService(new PrismaSessionStore(prisma), {
                    accessSecret: config.get('auth.accessSecret') ?? '',
                    accessTtlSec: config.get('auth.accessTtlSec') ?? 900,
                    refreshTtlDays: config.get('auth.refreshTtlDays') ?? 30,
                }),
                inject: [PrismaService, ConfigService],
            },
            AuthService,
            { provide: APP_GUARD, useClass: JwtAuthGuard },
            { provide: APP_GUARD, useClass: RolesGuard },
        ],
        exports: [AuthService, TokenService],
    })
], AuthModule);
export { AuthModule };
//# sourceMappingURL=auth.module.js.map