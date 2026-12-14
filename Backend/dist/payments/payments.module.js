var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
let PaymentsModule = class PaymentsModule {
};
PaymentsModule = __decorate([
    Module({
        imports: [NotificationsModule, LedgerModule],
        controllers: [PaymentsController],
        providers: [
            PaymentsService,
            Phase1PaymentsService,
            PayoutQueueService,
            {
                provide: PAYMENT_GATEWAY,
                inject: [ConfigService],
                useFactory: (config) => {
                    const provider = config.get('payments.provider');
                    if (provider === 'mock') {
                        return new MockPaymentGateway(config.get('payments.webhookSecret') ?? '', config.get('payments.checkoutBaseUrl') ?? 'https://mock.payments.local');
                    }
                    if (provider === 'razorpay') {
                        return new RazorpayPaymentGateway({
                            keyId: config.get('payments.razorpay.keyId') ?? '',
                            keySecret: config.get('payments.razorpay.keySecret') ?? '',
                            webhookSecret: config.get('payments.razorpay.webhookSecret') ?? '',
                            accountNumber: config.get('payments.razorpay.accountNumber') || undefined,
                            baseUrl: config.get('payments.razorpay.baseUrl') || undefined,
                            callbackUrl: config.get('payments.razorpay.callbackUrl') || undefined,
                        });
                    }
                    if (provider === 'disabled') {
                        return new DisabledPaymentGateway();
                    }
                    throw new Error(`Unsupported PAYMENT_PROVIDER "${String(provider)}"`);
                },
            },
        ],
        exports: [PaymentsService, Phase1PaymentsService, PayoutQueueService],
    })
], PaymentsModule);
export { PaymentsModule };
//# sourceMappingURL=payments.module.js.map