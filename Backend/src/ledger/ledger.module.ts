import { Module } from '@nestjs/common';

import { OpsModule } from '../ops/ops.module.js';
import { AdjustmentService } from './adjustment.service.js';
import { LedgerBackfillService } from './ledger-backfill.service.js';
import { LedgerIntegrityService } from './ledger-integrity.service.js';
import { LedgerService } from './ledger.service.js';

@Module({
  imports: [OpsModule],
  providers: [LedgerService, LedgerIntegrityService, LedgerBackfillService, AdjustmentService],
  exports: [LedgerService, LedgerIntegrityService, LedgerBackfillService, AdjustmentService],
})
export class LedgerModule {}
