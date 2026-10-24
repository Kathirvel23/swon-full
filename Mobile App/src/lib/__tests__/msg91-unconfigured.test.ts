/**
 * MSG91 wrapper — missing-configuration guard (Phase 5 deliverable).
 *
 * Separate file because the env module is mocked at import time: here the
 * widget credentials are absent, so no SDK call may ever be attempted.
 * The SDK is MOCKED; nothing here touches MSG91 or WhatsApp.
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
  isMsg91Configured: false,
  MSG91_WIDGET_ID: '',
  MSG91_TOKEN_AUTH: '',
  MSG91_OTP_LENGTH: 4,
}));

const widget = OTPWidget as unknown as {
  initializeWidget: jest.Mock;
  sendOTP: jest.Mock;
  verifyOTP: jest.Mock;
  retryOTP: jest.Mock;
};

describe('msg91 wrapper without configuration', () => {
  it('reports unavailable', () => {
    expect(msg91Available()).toBe(false);
  });

  it('refuses send/verify/retry and never calls the SDK', async () => {
    await expect(sendOtpViaMsg91('9876543210')).rejects.toMatchObject({
      kind: 'server',
      message: 'OTP is not configured',
    });
    await expect(verifyOtpViaMsg91('req-1', '1234')).rejects.toMatchObject({ kind: 'server' });
    await expect(retryOtpViaMsg91('req-1')).rejects.toMatchObject({ kind: 'server' });

    expect(widget.initializeWidget).not.toHaveBeenCalled();
    expect(widget.sendOTP).not.toHaveBeenCalled();
    expect(widget.verifyOTP).not.toHaveBeenCalled();
    expect(widget.retryOTP).not.toHaveBeenCalled();
  });
});
