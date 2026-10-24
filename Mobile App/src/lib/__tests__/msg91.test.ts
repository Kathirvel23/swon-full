/**
 * MSG91 widget wrapper tests (Phase 5 deliverable).
 *
 * The SDK is MOCKED — these tests prove WorkBridge's own handling (identifier
 * formatting, response parsing, error normalisation, retry channel, init-once),
 * NOT that MSG91/WhatsApp delivered anything. A mocked success is not delivery.
 *
 * jest-expo maps tsconfig `paths`, so '@msg91comm/sendotp-react-native' resolves
 * to the same module here and inside src/lib/msg91.ts — one mock, both imports.
 */
import { OTPWidget } from '@msg91comm/sendotp-react-native';

import { msg91Available, retryOtpViaMsg91, sendOtpViaMsg91, verifyOtpViaMsg91 } from '../msg91';

jest.mock('@msg91comm/sendotp-react-native', () => ({
  OTPWidget: {
    initializeWidget: jest.fn(async () => undefined),
    sendOTP: jest.fn(),
    verifyOTP: jest.fn(),
    retryOTP: jest.fn(),
  },
}));

// Faithful stand-in for src/api/client.ts#AppError (which pulls in the session
// store) — same shape the wrapper throws.
jest.mock('@/api/client', () => {
  class AppError extends Error {
    readonly kind: string;
    readonly code?: string;
    constructor(init: { kind: string; message: string; code?: string }) {
      super(init.message);
      this.name = 'AppError';
      this.kind = init.kind;
      this.code = init.code;
    }
  }
  return { AppError };
});

jest.mock('@/config/env', () => ({
  isMsg91Configured: true,
  MSG91_WIDGET_ID: 'test-widget-id',
  MSG91_TOKEN_AUTH: 'test-token-auth',
  MSG91_OTP_LENGTH: 4,
}));

const widget = OTPWidget as unknown as {
  initializeWidget: jest.Mock;
  sendOTP: jest.Mock;
  verifyOTP: jest.Mock;
  retryOTP: jest.Mock;
};

beforeEach(() => {
  widget.sendOTP.mockReset();
  widget.verifyOTP.mockReset();
  widget.retryOTP.mockReset();
});

describe('msg91 wrapper', () => {
  it('reports available when widget credentials are configured', () => {
    expect(msg91Available()).toBe(true);
  });

  it('initializes the widget once and normalizes the identifier (91 + number, no "+")', async () => {
    widget.sendOTP.mockResolvedValue({ type: 'success', message: 'req-1' });

    await sendOtpViaMsg91('9876543210');
    await sendOtpViaMsg91('9876543210');

    expect(widget.initializeWidget).toHaveBeenCalledTimes(1);
    expect(widget.initializeWidget).toHaveBeenCalledWith('test-widget-id', 'test-token-auth');
    expect(widget.sendOTP).toHaveBeenLastCalledWith({ identifier: '919876543210' });
  });

  it('returns the reqId from a successful send', async () => {
    widget.sendOTP.mockResolvedValue({ type: 'success', message: 'req-1' });
    await expect(sendOtpViaMsg91('9876543210')).resolves.toEqual({
      status: 'otp_sent',
      reqId: 'req-1',
    });
  });

  it('treats an access-token in the send response as already verified (one-tap)', async () => {
    widget.sendOTP.mockResolvedValue({ type: 'success', 'access-token': 'widget-token' });
    await expect(sendOtpViaMsg91('9876543210')).resolves.toEqual({
      status: 'verified',
      accessToken: 'widget-token',
    });
  });

  it('normalizes a provider send error to an AppError (message + code, no secrets)', async () => {
    widget.sendOTP.mockResolvedValue({ type: 'error', message: 'Invalid number', code: 401 });
    await expect(sendOtpViaMsg91('9876543210')).rejects.toMatchObject({
      name: 'AppError',
      kind: 'validation',
      message: 'Invalid number',
      code: '401',
    });
  });

  it('throws a readable AppError when the SDK returns nothing (not initialized)', async () => {
    widget.sendOTP.mockResolvedValue(undefined);
    await expect(sendOtpViaMsg91('9876543210')).rejects.toMatchObject({
      message: 'Could not send the code. Please try again.',
    });
  });

  it('verifies via the documented response keys (access-token, message fallback)', async () => {
    widget.verifyOTP.mockResolvedValueOnce({ type: 'success', 'access-token': 'token-a' });
    await expect(verifyOtpViaMsg91('req-1', '1234')).resolves.toEqual({ accessToken: 'token-a' });

    widget.verifyOTP.mockResolvedValueOnce({ type: 'success', message: 'token-b' });
    await expect(verifyOtpViaMsg91('req-1', '1234')).resolves.toEqual({ accessToken: 'token-b' });

    expect(widget.verifyOTP).toHaveBeenCalledWith({ reqId: 'req-1', otp: '1234' });
  });

  it('rejects an expired/invalid OTP with the provider message', async () => {
    widget.verifyOTP.mockResolvedValue({ type: 'error', message: 'OTP expired', code: 418 });
    await expect(verifyOtpViaMsg91('req-1', '0000')).rejects.toMatchObject({
      message: 'OTP expired',
      code: '418',
    });
  });

  it('never treats a provider "already verified" error as success', async () => {
    // MSG91 answers like this when the same reqId is verified twice (e.g. the
    // device retried after a failed backend exchange). It is an ERROR, not a
    // token — accepting it would mint a session without a provider access-token.
    widget.verifyOTP.mockResolvedValue({ type: 'error', message: 'OTP already verified' });
    await expect(verifyOtpViaMsg91('req-1', '1234')).rejects.toMatchObject({
      name: 'AppError',
      kind: 'validation',
      message: 'OTP already verified',
    });
  });

  it('resends explicitly on WhatsApp (12) and returns the fresh reqId', async () => {
    widget.retryOTP.mockResolvedValue({ type: 'success', message: 'req-2' });
    await expect(retryOtpViaMsg91('req-1')).resolves.toEqual({ reqId: 'req-2' });
    expect(widget.retryOTP).toHaveBeenCalledWith({ reqId: 'req-1', retryChannel: 12 });
  });

  it('keeps the previous reqId when a successful retry omits the new one', async () => {
    widget.retryOTP.mockResolvedValue({ type: 'success' });
    await expect(retryOtpViaMsg91('req-1')).resolves.toEqual({ reqId: 'req-1' });
  });

  it('never logs the OTP or the widget token', async () => {
    const spies = [jest.spyOn(console, 'log'), jest.spyOn(console, 'warn'), jest.spyOn(console, 'error')];
    widget.verifyOTP.mockResolvedValue({ type: 'success', 'access-token': 'secret-token-value' });
    await verifyOtpViaMsg91('req-1', '4321');
    for (const spy of spies) {
      for (const call of spy.mock.calls) {
        const text = JSON.stringify(call);
        expect(text).not.toContain('4321');
        expect(text).not.toContain('secret-token-value');
      }
      spy.mockRestore();
    }
  });
});
