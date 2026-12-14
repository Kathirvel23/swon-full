export declare const PAYMENT_GATEWAY: unique symbol;
export type CollectionSimulation = 'SUCCESS' | 'FAILURE' | 'PENDING' | 'TIMEOUT' | 'CANCELLED';
export type PayoutSimulation = 'SUCCESS' | 'FAILURE' | 'TIMEOUT' | 'PENDING';
export interface SimulationHint {
    collection?: CollectionSimulation;
    payout?: PayoutSimulation;
}
export interface CreateCollectionInput {
    orderPublicId: string;
    amountPaise: bigint;
    currency: 'INR';
    description: string;
    idempotencyKey: string;
    simulation?: SimulationHint;
}
export interface CreateCollectionResult {
    provider: string;
    providerOrderId: string;
    checkoutUrl: string;
}
export type PaymentEventType = 'PAYMENT_PAID' | 'PAYMENT_FAILED' | 'PAYMENT_PENDING' | 'PAYMENT_CANCELLED' | 'PAYMENT_EXPIRED' | 'REFUND_SUCCEEDED' | 'REFUND_FAILED';
export interface PaymentEvent {
    provider: string;
    eventId: string;
    type: PaymentEventType;
    providerOrderId: string;
    providerPaymentId?: string;
    amountPaise: string;
    currency: 'INR';
    occurredAt: string;
    reason?: string;
}
export interface CreatePayoutInput {
    payoutPublicId: string;
    amountPaise: bigint;
    currency: 'INR';
    recipientRef: string;
    description: string;
    idempotencyKey: string;
    simulation?: PayoutSimulation;
}
export interface PayoutResult {
    status: 'PAID' | 'FAILED' | 'PROCESSING';
    providerTransferId?: string;
    errorCode?: string;
    reason?: string;
}
export interface RefundInput {
    orderPublicId: string;
    providerPaymentId: string;
    amountPaise: bigint;
    currency: 'INR';
    reason: string;
    idempotencyKey: string;
}
export interface RefundResult {
    status: 'SUCCEEDED' | 'FAILED';
    providerRefundId?: string;
    reason?: string;
}
export interface PaymentGatewayPort {
    readonly name: string;
    readonly available: boolean;
    createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult>;
    verifyWebhook(headers: Record<string, string | string[] | undefined>, body: unknown): PaymentEvent;
    createPayout(input: CreatePayoutInput): Promise<PayoutResult>;
    lookupPayout?(input: {
        idempotencyKey: string;
        payoutPublicId: string;
    }): Promise<PayoutResult | null>;
    lookupRefund?(input: {
        idempotencyKey: string;
        orderPublicId: string;
    }): Promise<RefundResult | null>;
    refund(input: RefundInput): Promise<RefundResult>;
    buildSimulatedEvent(order: {
        providerOrderId: string;
        currency: 'INR';
    }, outcome: CollectionSimulation): {
        event: PaymentEvent;
        signature: string;
    };
}
