import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { DisabledPaymentGateway } from './adapters/disabled-gateway.adapter.js';
import { MockPaymentGateway } from './adapters/mock-gateway.adapter.js';
import { PAYMENT_GATEWAY } from './payment-gateway.port.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { Phase1PaymentsService } from './phase1-payments.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    Phase1PaymentsService,
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('payments.provider');
        if (provider === 'mock') {
          return new MockPaymentGateway(
            config.get<string>('payments.webhookSecret') ?? '',
            config.get<string>('payments.checkoutBaseUrl') ?? 'https://mock.payments.local',
          );
        }
        if (provider === 'disabled') {
          // Production default: boot with payments off, fail loudly per request.
          return new DisabledPaymentGateway();
        }
        // Phase 2 registers the approved adapter here.
        throw new Error(`Unsupported PAYMENT_PROVIDER "${String(provider)}"`);
      },
    },
  ],
  exports: [PaymentsService, Phase1PaymentsService],
})
export class PaymentsModule {}
