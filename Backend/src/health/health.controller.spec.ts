import { describe, expect, it, vi } from 'vitest';

import { HealthController } from './health.controller.js';

const makeRes = () => ({ status: vi.fn().mockReturnThis() }) as any;

const makePrisma = (behaviour: 'up' | 'down') =>
  ({
    $queryRaw: vi.fn().mockImplementation(() =>
      behaviour === 'up' ? Promise.resolve([{ ok: 1 }]) : Promise.reject(new Error('pool timeout')),
    ),
  }) as any;

describe('HealthController', () => {
  it('reports ok and 200 when the database answers', async () => {
    const res = makeRes();
    const result = await new HealthController(makePrisma('up')).getHealth(res);

    expect(result.data.status).toBe('ok');
    expect(result.data.service).toBe('workbridge-api');
    expect(result.data.db).toBe('up');
    expect(result.data.dbLatencyMs).not.toBeNull();
    expect(Number.isNaN(Date.parse(result.data.timestamp))).toBe(false);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('reports degraded and 503 when the database is unreachable', async () => {
    const res = makeRes();
    const result = await new HealthController(makePrisma('down')).getHealth(res);

    expect(result.data.status).toBe('degraded');
    expect(result.data.db).toBe('down');
    expect(result.data.dbLatencyMs).toBeNull();
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
