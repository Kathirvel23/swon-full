import type { CreateCollectionInput, CreateCollectionResult, CreatePayoutInput, PaymentEvent, PaymentGatewayPort, PayoutResult, RefundInput, RefundResult } from '../payment-gateway.port.js';
export declare class DisabledPaymentGateway implements PaymentGatewayPort {
    readonly name = "disabled";
    readonly available = false;
    private off;
    createCollection(_input: CreateCollectionInput): Promise<CreateCollectionResult>;
    verifyWebhook(): PaymentEvent;
    createPayout(_input: CreatePayoutInput): Promise<PayoutResult>;
    refund(_input: RefundInput): Promise<RefundResult>;
    buildSimulatedEvent(): {
        event: PaymentEvent;
        signature: string;
    };
}
