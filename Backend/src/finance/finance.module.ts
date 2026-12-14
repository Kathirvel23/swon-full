import { Module } from '@nestjs/common';

import { LedgerModule } from '../ledger/ledger.module.js';
import { OpsModule } from '../ops/ops.module.js';
import { ReconciliationModule } from '../reconciliation/reconciliation.module.js';
import { FinanceController } from './finance.controller.js';
import { FinancialPeriodService } from './financial-period.service.js';

@Module({
  imports: [LedgerModule, ReconciliationModule, OpsModule],
  controllers: [FinanceController],
  providers: [FinancialPeriodService],
  exports: [FinancialPeriodService],
})
export class FinanceModule {}
