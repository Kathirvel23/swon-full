import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';

/**
 * Money capabilities come from the SERVER, never from the build mode.
 *
 * The app used to decide with `APP_ENV !== 'production'`, which meant a Play
 * build hid every payment screen even when the API could take payment — and a
 * development build showed a checkout against a server that answers 503. The
 * API now publishes what it can actually do (provider wired? payouts enabled?)
 * on the public health endpoint, so one server-side switch changes the UI
 * without a rebuild.
 */
export type MoneyCapabilities = {
  paymentsLive: boolean;
  payoutsLive: boolean;
  paymentProvider: string;
};

/** While the probe is in flight — or if it fails — treat money as OFF. */
const MONEY_OFF: MoneyCapabilities = {
  paymentsLive: false,
  payoutsLive: false,
  paymentProvider: 'unknown',
};

type HealthPayload = {
  status: string;
  db: 'up' | 'down';
  capabilities?: Partial<MoneyCapabilities>;
};

export function useMoneyCapabilities(): MoneyCapabilities {
  const q = useQuery({
    queryKey: ['money-capabilities'],
    queryFn: async (): Promise<MoneyCapabilities> => {
      const h = await api.get<HealthPayload>('/health');
      const c = h.capabilities ?? {};
      return {
        paymentsLive: c.paymentsLive === true,
        payoutsLive: c.payoutsLive === true,
        paymentProvider: c.paymentProvider ?? 'unknown',
      };
    },
    // A capability flip is a deploy-time event; no need to poll it hard.
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  return q.data ?? MONEY_OFF;
}
