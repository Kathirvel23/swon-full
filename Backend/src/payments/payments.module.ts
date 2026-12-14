import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { LedgerModule } from '../ledger/ledger.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { DisabledPaymentGateway } from './adapters/disabled-gateway.adapter.js';
import { MockPaymentGateway } from './adapters/mock-gateway.adapter.js';
import { RazorpayPaymentGateway } from './adapters/razorpay.adapter.js';
import { PAYMENT_GATEWAY } from './payment-gateway.port.js';
import { PayoutQueueService } from './payout-queue.service.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { Phase1PaymentsService } from './phase1-payments.service.js';

@Module({
  imports: [NotificationsModule, LedgerModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    Phase1PaymentsService,
    // P0-3: the only component that talks to the money-moving adapter.
    PayoutQueueService,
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
        if (provider === 'razorpay') {
          return new RazorpayPaymentGateway({
            keyId: config.get<string>('payments.razorpay.keyId') ?? '',
            keySecret: config.get<string>('payments.razorpay.keySecret') ?? '',
            webhookSecret: config.get<string>('payments.razorpay.webhookSecret') ?? '',
            accountNumber: config.get<string>('payments.razorpay.accountNumber') || undefined,
            baseUrl: config.get<string>('payments.razorpay.baseUrl') || undefined,
            callbackUrl: config.get<string>('payments.razorpay.callbackUrl') || undefined,
          });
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
  exports: [PaymentsService, Phase1PaymentsService, PayoutQueueService],
})
export class PaymentsModule {}
