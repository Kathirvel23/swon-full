import { afterEach, describe, expect, it, vi } from 'vitest';

import { normalizeMsg91Phone } from '../auth.service.js';
import { Msg91WidgetVerifier } from '../msg91.service.js';

/**
 * MSG91 widget access-token verification (unit — no network). Proves the
 * server-side gate: a bogus/absent token never yields a verified identifier,
 * and a missing Authkey is a deployment 503 (never a silent pass).
 */

const jsonResponse = (body: unknown, status = 200): Response =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response;

const verifier = (authkey = 'test-authkey') =>
  new Msg91WidgetVerifier({ authkey, baseUrl: 'https://msg91.test/api/v5/widget' });

afterEach(() => vi.unstubAllGlobals());

describe('Msg91WidgetVerifier.verifyAccessToken', () => {
  it('returns the verified identifier on success (message carries the number)', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ type: 'success', message: '919876543210' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifier().verifyAccessToken('a'.repeat(40));

    expect(result).toEqual({ identifier: '919876543210' });
    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const [url, init] = call;
    expect(String(url)).toContain('/verifyAccessToken');
    expect(init.headers).toMatchObject({ authkey: 'test-authkey' });
    // the access-token travels in the body, never the URL / logs
    expect(String(url)).not.toContain('a'.repeat(40));
  });

  it('rejects a MSG91 error with MSG91_VERIFY_FAILED', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ type: 'error', message: 'Invalid token' }, 200)));
    await expect(verifier().verifyAccessToken('b'.repeat(40))).rejects.toMatchObject({
      code: 'MSG91_VERIFY_FAILED',
    });
  });

  it('never treats an IP-security rejection (code 418) as success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ type: 'error', message: 'AuthenticationFailure', code: '418' }, 200),
      ),
    );
    await expect(verifier().verifyAccessToken('f'.repeat(40))).rejects.toMatchObject({
      code: 'MSG91_VERIFY_FAILED',
    });
  });

  it('rejects an empty success message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ type: 'success', message: '   ' })));
    await expect(verifier().verifyAccessToken('c'.repeat(40))).rejects.toMatchObject({
      code: 'MSG91_VERIFY_FAILED',
    });
  });

  it('maps a transport failure to SERVICE_UNAVAILABLE', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('ECONNRESET'))));
    await expect(verifier().verifyAccessToken('d'.repeat(40))).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('refuses to verify when the server Authkey is not configured', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(verifier('').verifyAccessToken('e'.repeat(40))).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('normalizeMsg91Phone', () => {
  it('accepts MSG91 country-code output and bare 10-digit numbers', () => {
    expect(normalizeMsg91Phone('919876543210')).toBe('+919876543210');
    expect(normalizeMsg91Phone('9876543210')).toBe('+919876543210');
    expect(normalizeMsg91Phone('+91 98765 43210')).toBe('+919876543210');
  });

  it('rejects emails, non-Indian numbers and malformed Indian numbers', () => {
    expect(normalizeMsg91Phone('alpha@gmail.com')).toBeNull();
    expect(normalizeMsg91Phone('442071234567')).toBeNull();
    expect(normalizeMsg91Phone('912345678901')).toBeNull(); // +91 but leading digit 2
    expect(normalizeMsg91Phone('12345')).toBeNull();
  });
});
