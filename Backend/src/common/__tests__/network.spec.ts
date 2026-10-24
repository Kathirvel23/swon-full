import { beforeEach, describe, expect, it, vi } from 'vitest';

const { setDefaultResultOrder } = vi.hoisted(() => ({ setDefaultResultOrder: vi.fn() }));

vi.mock('node:dns', () => ({ setDefaultResultOrder }));

const { preferIpv4 } = await import('../network.js');

/**
 * Regression guard for the production MSG91 418: the backend must resolve
 * provider hosts IPv4-first, otherwise Node picks the host's un-allow-listed
 * IPv6 egress and MSG91 rejects every verifyAccessToken call.
 */
describe('preferIpv4', () => {
  beforeEach(() => setDefaultResultOrder.mockClear());

  it("sets the resolver order to 'ipv4first'", () => {
    preferIpv4();
    expect(setDefaultResultOrder).toHaveBeenCalledTimes(1);
    expect(setDefaultResultOrder).toHaveBeenCalledWith('ipv4first');
  });

  it('is idempotent (safe to call more than once at startup)', () => {
    preferIpv4();
    preferIpv4();
    expect(setDefaultResultOrder).toHaveBeenCalledWith('ipv4first');
  });
});
