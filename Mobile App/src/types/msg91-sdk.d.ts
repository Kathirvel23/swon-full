/**
 * Type shim for the MSG91 OTP widget SDK (`@msg91comm/sendotp-react-native`).
 *
 * The published package ships raw TypeScript (`main: index.ts`) that does not
 * typecheck under this project's strict config (its own files raise errors).
 * This shim declares only the small surface WorkBridge uses, so `tsc` stays
 * green; Metro still loads the REAL package at runtime (tsconfig `paths`
 * affects types only). Keep in sync if the SDK API changes.
 */

export interface Msg91WidgetResponse {
  type?: 'success' | 'error';
  /** sendOTP/retryOTP → reqId; verifyOTP success → may carry the access token. */
  message?: string;
  /** Present on successful verification (the token we validate server-side). */
  'access-token'?: string;
  /** true when invisible/one-tap verification completed during sendOTP. */
  invisibleVerified?: boolean;
  code?: number;
}

export interface SendOtpBody {
  /** Mobile with country code and no "+" (e.g. "919876543210") or an email. */
  identifier: string;
  /** Truecaller fallback session id — unused by WorkBridge. */
  reqId?: string;
}

export interface VerifyOtpBody {
  reqId: string;
  otp: string;
}

export interface RetryOtpBody {
  reqId: string;
  retryChannel?: number | string;
}

export declare const OTPWidget: {
  initializeWidget(widgetId: string, tokenAuth: string): Promise<void>;
  sendOTP(body: SendOtpBody): Promise<Msg91WidgetResponse>;
  verifyOTP(body: VerifyOtpBody): Promise<Msg91WidgetResponse>;
  retryOTP(body: RetryOtpBody): Promise<Msg91WidgetResponse>;
  getWidgetProcess(): Promise<Msg91WidgetResponse>;
};
