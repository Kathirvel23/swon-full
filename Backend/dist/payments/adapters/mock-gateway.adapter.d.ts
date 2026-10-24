import type { CollectionSimulation, CreateCollectionInput, CreateCollectionResult, CreatePayoutInput, PaymentEvent, PaymentGatewayPort, PayoutResult, RefundInput, RefundResult } from '../payment-gateway.port.js';
export declare class MockPaymentGateway implements PaymentGatewayPort {
    private readonly webhookSecret;
    private readonly checkoutBaseUrl;
    readonly name = "mock";
    constructor(webhookSecret: string, checkoutBaseUrl: string);
    createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult>;
    signBody(body: unknown): string;
    verifyWebhook(headers: Record<string, string | string[] | undefined>, body: unknown): PaymentEvent;
    private parseEvent;
    createPayout(input: CreatePayoutInput): Promise<PayoutResult>;
    refund(input: RefundInput): Promise<RefundResult>;
    buildSimulatedEvent(order: {
        providerOrderId: string;
        currency: 'INR';
    }, outcome: CollectionSimulation): {
        event: PaymentEvent;
        signature: string;
    };
}
