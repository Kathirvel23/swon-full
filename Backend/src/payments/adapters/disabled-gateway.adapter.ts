import { ApiError } from '../../common/api-error.js';
import type {
  CreateCollectionInput,
  CreateCollectionResult,
  CreatePayoutInput,
  PaymentEvent,
  PaymentGatewayPort,
  PayoutResult,
  RefundInput,
  RefundResult,
} from '../payment-gateway.port.js';

/**
 * Production placeholder (added 2026-10-23).
 *
 * Before this, a production boot with `PAYMENT_PROVIDER` unset resolved to
 * `mock` and threw during configuration load, so the whole API refused to
 * start — the crash-loop behind the api.swon.in 502. Production now boots with
 * payments switched OFF (the default there is `disabled`) and every route that
 * could move money fails loudly with a retryable SERVICE_UNAVAILABLE instead.
 *
 * That keeps the promise intact: no code path can treat "payments not
 * configured" as "money moved".
 */
export class DisabledPaymentGateway implements PaymentGatewayPort {
  readonly name = 'disabled';
  /**
   * P0-3: the payout queue reads this to park work instead of retrying against
   * a provider that is switched off — no attempt is consumed, nothing is lost.
   */
  readonly available = false;

  private off(operation: string): never {
    throw new ApiError(
      'SERVICE_UNAVAILABLE',
      `Online payments are not enabled on this server (${operation}) — configure a payment provider`,
    );
  }

  createCollection(_input: CreateCollectionInput): Promise<CreateCollectionResult> {
    return this.off('createCollection');
  }

  verifyWebhook(): PaymentEvent {
    return this.off('verifyWebhook');
  }

  createPayout(_input: CreatePayoutInput): Promise<PayoutResult> {
    return this.off('createPayout');
  }

  refund(_input: RefundInput): Promise<RefundResult> {
    return this.off('refund');
  }

  buildSimulatedEvent(): { event: PaymentEvent; signature: string } {
    return this.off('buildSimulatedEvent');
  }
}
