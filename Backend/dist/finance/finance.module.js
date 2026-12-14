var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { LedgerModule } from '../ledger/ledger.module.js';
import { OpsModule } from '../ops/ops.module.js';
import { ReconciliationModule } from '../reconciliation/reconciliation.module.js';
import { FinanceController } from './finance.controller.js';
import { FinancialPeriodService } from './financial-period.service.js';
let FinanceModule = class FinanceModule {
};
FinanceModule = __decorate([
    Module({
        imports: [LedgerModule, ReconciliationModule, OpsModule],
        controllers: [FinanceController],
        providers: [FinancialPeriodService],
        exports: [FinancialPeriodService],
    })
], FinanceModule);
export { FinanceModule };
//# sourceMappingURL=finance.module.js.map