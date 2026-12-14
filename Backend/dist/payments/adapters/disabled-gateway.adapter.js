import { ApiError } from '../../common/api-error.js';
export class DisabledPaymentGateway {
    name = 'disabled';
    available = false;
    off(operation) {
        throw new ApiError('SERVICE_UNAVAILABLE', `Online payments are not enabled on this server (${operation}) — configure a payment provider`);
    }
    createCollection(_input) {
        return this.off('createCollection');
    }
    verifyWebhook() {
        return this.off('verifyWebhook');
    }
    createPayout(_input) {
        return this.off('createPayout');
    }
    refund(_input) {
        return this.off('refund');
    }
    buildSimulatedEvent() {
        return this.off('buildSimulatedEvent');
    }
}
//# sourceMappingURL=disabled-gateway.adapter.js.map