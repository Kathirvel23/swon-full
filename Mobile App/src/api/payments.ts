import { api } from './client';
import { idemKey } from './applications';

/**
 * Phase 1 payment client — mock provider only. The UI never decides success;
 * it shows the backend-confirmed order/payout state.
 */

export type PaymentAllocation = {
  earningPublicId: string;
  workerPublicId: string;
  workerName: string;
  grossPaise: number;
  commissionPaise: number;
  netPaise: number;
};

export type PaymentPayout = {
  publicId: string;
  status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REVERSED';
  amountPaise: number;
  failureReason?: string | null;
  providerTransferId?: string | null;
};

export type PaymentOrder = {
  publicId: string;
  kind: 'COLLECTION';
  status: 'CREATED' | 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';
  jobPublicId: string;
  jobTitle: string;
  grossPaise: number;
  commissionPaise: number;
  netPaise: number;
  gatewayFeePaise: number;
  taxPaise: number;
  amountPaise: number;
  currency: 'INR';
  provider?: string | null;
  providerOrderId?: string | null;
  checkoutUrl?: string | null;
  failureReason?: string | null;
  allocations: PaymentAllocation[];
  payouts?: PaymentPayout[];
  createdAt: string;
  paidAt?: string | null;
};

export type PaymentPreview = {
  jobPublicId: string;
  jobTitle: string;
  currency: 'INR';
  grossPaise: number;
  commissionPaise: number;
  netPaise: number;
  gatewayFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  commissionRateBp: number;
  commissionPolicyVersion: number;
  allocations: PaymentAllocation[];
  collectable: boolean;
  blockedReason?: string | null;
  existingOrder?: { publicId: string; status: string } | null;
};

export type WorkerPayout = {
  publicId: string;
  status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REVERSED';
  amountPaise: number;
  currency: 'INR';
  providerTransferId?: string | null;
  failureReason?: string | null;
  jobPublicId: string;
  jobTitle: string;
  earningPublicId: string;
  createdAt: string;
  paidAt?: string | null;
};

export const phase1PaymentsApi = {
  preview: (jobPublicId: string) =>
    api.get<PaymentPreview>(`/payments/orders/preview?jobPublicId=${encodeURIComponent(jobPublicId)}`),
  create: (jobPublicId: string) =>
    api.post<PaymentOrder>(
      '/payments/orders',
      { jobPublicId },
      { headers: { 'Idempotency-Key': idemKey('pay') } },
    ),
  confirm: (orderPublicId: string) =>
    api.post<PaymentOrder>(`/payments/orders/${orderPublicId}/mock-confirm`, {}),
  order: (orderPublicId: string) => api.get<PaymentOrder>(`/payments/orders/${orderPublicId}`),
  myPayouts: () => api.get<WorkerPayout[]>('/payments/payouts'),
};
