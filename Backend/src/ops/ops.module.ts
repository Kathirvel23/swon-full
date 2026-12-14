import { Module } from '@nestjs/common';

import { OpsAlertService } from '../finance/ops-alert.service.js';
import { RunLockService } from '../finance/ops-run-lock.service.js';

@Module({
  providers: [RunLockService, OpsAlertService],
  exports: [RunLockService, OpsAlertService],
})
export class OpsModule {}
