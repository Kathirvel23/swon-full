import type { CollectionSimulation, CreateCollectionInput, CreateCollectionResult, CreatePayoutInput, PaymentEvent, PaymentGatewayPort, PayoutResult, RefundInput, RefundResult } from '../payment-gateway.port.js';
export type RazorpayConfig = {
    keyId: string;
    keySecret: string;
    webhookSecret: string;
    accountNumber?: string;
    baseUrl?: string;
    callbackUrl?: string;
    fetchImpl?: typeof fetch;
    now?: () => number;
};
export declare class RazorpayPaymentGateway implements PaymentGatewayPort {
    private readonly config;
    readonly name = "razorpay";
    readonly available = true;
    private readonly baseUrl;
    private readonly fetchImpl;
    private readonly callbackUrl?;
    constructor(config: RazorpayConfig);
    createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult>;
    verifyWebhook(headers: Record<string, string | string[] | undefined>, body: unknown): PaymentEvent;
    private parseEvent;
    createPayout(input: CreatePayoutInput): Promise<PayoutResult>;
    lookupPayout(input: {
        idempotencyKey: string;
        payoutPublicId: string;
    }): Promise<PayoutResult | null>;
    private toPayoutResult;
    refund(input: RefundInput): Promise<RefundResult>;
    lookupRefund?: undefined;
    buildSimulatedEvent(_order: {
        providerOrderId: string;
        currency: 'INR';
    }, _outcome: CollectionSimulation): {
        event: PaymentEvent;
        signature: string;
    };
    private authHeader;
    private request;
}
