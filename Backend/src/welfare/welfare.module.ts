import { Module } from '@nestjs/common';

import { WelfareController } from './welfare.controller.js';
import { WelfareService } from './welfare.service.js';

/** Welfare catalog (§14 row 15): public read of the admin-configured taxonomy. */
@Module({
  controllers: [WelfareController],
  providers: [WelfareService],
  exports: [WelfareService],
})
export class WelfareModule {}
