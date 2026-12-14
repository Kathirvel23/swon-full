import { Module } from '@nestjs/common';

import { LedgerModule } from '../ledger/ledger.module.js';
import { SettlementService } from './settlement.service.js';

@Module({
  imports: [LedgerModule],
  providers: [SettlementService],
  exports: [SettlementService],
})
export class ReconciliationModule {}
