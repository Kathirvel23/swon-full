import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AuthModule } from './auth/auth.module.js';
import configuration from './config/configuration.js';
import { HealthModule } from './health/health.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { ApplicationsModule } from './applications/applications.module.js';
import { AttendanceModule } from './attendance/attendance.module.js';
import { ReferralsModule } from './referrals/referrals.module.js';
import { ManagerModule } from './manager/manager.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { RatingsModule } from './ratings/ratings.module.js';
import { MatchingModule } from './matching/matching.module.js';
import { AdminModule } from './admin/admin.module.js';
import { FinanceModule } from './finance/finance.module.js';
import { ComplaintsModule } from './complaints/complaints.module.js';
import { KycModule } from './kyc/kyc.module.js';
import { CatalogController } from './meta/catalog.controller.js';
import { ConfigController } from './meta/config.controller.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { StaffModule } from './staff/staff.module.js';
import { WelfareModule } from './welfare/welfare.module.js';

/**
 * Root module. Wave wiring (execution plan §7): W1 Prisma/Auth/Profiles +
 * /config + /catalog; W2 KYC + notifications (inbox/outbox/devices).
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    // Baseline abuse protection (added 2026-10-30). Per client IP, per route
    // handler: 150 requests / minute. Auth additionally has its own per-phone
    // cooldown and attempt cap, and KYC has its own endpoint budgets — this is
    // the floor that stops a script from hammering the public API.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 150 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    ProfilesModule,
    NotificationsModule,
    KycModule,
    JobsModule,
    ApplicationsModule,
    AttendanceModule,
    PaymentsModule,
    ReferralsModule,
    ManagerModule,
    RatingsModule,
    MatchingModule,
    ComplaintsModule,
    AdminModule,
    StaffModule,
    WelfareModule,
    FinanceModule,
  ],
  controllers: [ConfigController, CatalogController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
