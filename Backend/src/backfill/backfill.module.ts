import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { BackfillService } from './backfill.service.js';

@Module({
  imports: [NotificationsModule],
  providers: [BackfillService],
  exports: [BackfillService],
})
export class BackfillModule {}
