import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import { Msg91SmsAdapter } from '../sms.service.js';

/**
 * Server-side SMS channel (added 2026-10-30 for the Play release).
 *
 * The gate being proved: production can never "send" an OTP through the
 * simulated adapter (that adapter hands the code back in the JSON response and
 * writes fake 'SENT' rows). With MSG91 configured, one vendor call happens and
 * the audit row says msg91; without a template id, the call fails closed with a
 * 503 BEFORE anything is recorded as sent.
 */

const textResponse = (body: string, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  }) as unknown as Response;

const prismaStub = () => ({
  smsLog: { create: vi.fn(async (_args: { data: Record<string, unknown> }) => ({})) },
});

/** The audit row the adapter wrote, typed without losing the mock. */
const writtenRow = (
  prisma: ReturnType<typeof prismaStub>,
): Record<string, unknown> => {
  const calls = prisma.smsLog.create.mock.calls as unknown as Array<[{ data: Record<string, unknown> }]>;
  return calls[0][0].data;
};

const adapter = (
  prisma: ReturnType<typeof prismaStub>,
  opts: Partial<{ authkey: string; templateId: string }> = {},
) =>
  new Msg91SmsAdapter(prisma as never, {
    authkey: opts.authkey ?? 'test-authkey',
    templateId: opts.templateId ?? 'TPL_OTP_LOGIN',
    baseUrl: 'https://msg91.test/api/v5',
    timeoutMs: 2000,
  });

afterEach(() => vi.unstubAllGlobals());

describe('Msg91SmsAdapter', () => {
  it('sends the code to the vendor and records a msg91 SENT row', async () => {
    const prisma = prismaStub();
    const fetchMock = vi.fn(async () => textResponse('{"type":"success","message":"x"}'));
    vi.stubGlobal('fetch', fetchMock);

    await adapter(prisma).sendOtp('9876543210', '123456');

    const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toContain('/otp');
    expect(String(url)).toContain('template_id=TPL_OTP_LOGIN');
    expect(String(url)).toContain('mobile=919876543210');
    expect(String(url)).toContain('otp=123456');

    expect(prisma.smsLog.create).toHaveBeenCalledTimes(1);
    const row = writtenRow(prisma);
    expect(row.providerRef).toBe('msg91');
    expect(row.status).toBe('SENT');
    // The raw phone never reaches the audit table (§23).
    expect(row.phoneHash).not.toContain('9876543210');
  });

  it('fails closed when the template id is missing — no vendor call, no SENT row', async () => {
    const prisma = prismaStub();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(adapter(prisma, { templateId: '' }).sendOtp('9876543210', '123456')).rejects.toThrow(
      ApiError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.smsLog.create).not.toHaveBeenCalled();
  });

  it('records FAILED and surfaces 503 when the vendor rejects the send', async () => {
    const prisma = prismaStub();
    vi.stubGlobal('fetch', vi.fn(async () => textResponse('{"type":"error"}', 200)));

    await expect(adapter(prisma).sendOtp('9876543210', '123456')).rejects.toThrow(ApiError);

    const row = writtenRow(prisma);
    expect(row.status).toBe('FAILED');
    expect(row.providerRef).toBe('msg91');
  });
});
