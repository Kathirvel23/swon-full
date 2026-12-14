import { describe, expect, it, vi } from 'vitest';

import { HealthController } from './health.controller.js';

const makeRes = () => ({ status: vi.fn().mockReturnThis() }) as any;

const makeConfig = (provider: string, payouts: boolean) =>
  ({ get: (key: string) => (key === 'payments.provider' ? provider : key === 'payments.payoutsEnabled' ? payouts : undefined) }) as any;

const makePrisma = (behaviour: 'up' | 'down') =>
  ({
    $queryRaw: vi.fn().mockImplementation(() =>
      behaviour === 'up' ? Promise.resolve([{ ok: 1 }]) : Promise.reject(new Error('pool timeout')),
    ),
  }) as any;

describe('HealthController', () => {
  it('reports ok and 200 when the database answers', async () => {
    const res = makeRes();
    const result = await new HealthController(makePrisma('up'), makeConfig('disabled', false)).getHealth(res);

    expect(result.data.status).toBe('ok');
    expect(result.data.service).toBe('workbridge-api');
    expect(result.data.db).toBe('up');
    expect(result.data.dbLatencyMs).not.toBeNull();
    expect(Number.isNaN(Date.parse(result.data.timestamp))).toBe(false);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('reports degraded and 503 when the database is unreachable', async () => {
    const res = makeRes();
    const result = await new HealthController(makePrisma('down'), makeConfig('disabled', false)).getHealth(res);

    expect(result.data.status).toBe('degraded');
    expect(result.data.db).toBe('down');
    expect(result.data.dbLatencyMs).toBeNull();
    expect(res.status).toHaveBeenCalledWith(503);
  });

  it('reports money capabilities from config, not from a build flag', async () => {
    const off = await new HealthController(makePrisma('up'), makeConfig('disabled', true)).getHealth(makeRes());
    expect(off.data.capabilities).toEqual({ paymentsLive: false, payoutsLive: false, paymentProvider: 'disabled' });

    const liveNoPayouts = await new HealthController(makePrisma('up'), makeConfig('razorpay', false)).getHealth(makeRes());
    expect(liveNoPayouts.data.capabilities).toEqual({ paymentsLive: true, payoutsLive: false, paymentProvider: 'razorpay' });

    const liveWithPayouts = await new HealthController(makePrisma('up'), makeConfig('razorpay', true)).getHealth(makeRes());
    expect(liveWithPayouts.data.capabilities).toEqual({ paymentsLive: true, payoutsLive: true, paymentProvider: 'razorpay' });
  });
});
