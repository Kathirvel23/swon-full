import { z } from 'zod';

import { accountStatusSchema, phoneSchema, publicIdSchema, roleSchema } from './common.js';

/**
 * /auth — sessions, OTP, tokens (architecture §14 row 1, §15 token model).
 * Phone-first, no passwords. Access ~15 min; refresh ~30 d, rotates on use;
 * replay of a rotated refresh revokes the whole family (REFRESH_TOKEN_REUSED).
 */

export const otpRequestInputSchema = z.object({
  phone: phoneSchema,
  /**
   * Where this code should be delivered. `whatsapp` is the admin console's
   * channel (MSG91 WhatsApp template message); omitted/`sms` keeps SMS.
   */
  channel: z.enum(['sms', 'whatsapp']).optional(),
});
export type OtpRequestInput = z.infer<typeof otpRequestInputSchema>;

export const otpRequestOutputSchema = z.object({
  challengeId: publicIdSchema,
  /** seconds until the next legal request (cooldown) */
  cooldownSec: z.number().int().nonnegative(),
  expiresSec: z.number().int().positive(),
  /** Display-ready mask of the number the code went to, e.g. +91 8*******11. */
  maskedPhone: z.string().optional(),
  /** Channel the server used for this code. */
  channel: z.enum(['sms', 'whatsapp']).optional(),
  /** How many digits the server generated (OTP_LENGTH) — the field sizes to it. */
  codeLength: z.number().int().min(4).max(8).optional(),
  /**
   * Development only, when OTP_SIM=true: the raw 6-digit code, so dev builds
   * can complete login without a real SMS vendor. MUST be absent in production.
   */
  devCode: z.string().regex(/^\d{4,8}$/).optional(),
});
export type OtpRequestOutput = z.infer<typeof otpRequestOutputSchema>;

export const otpVerifyInputSchema = z.object({
  challengeId: publicIdSchema,
  code: z.string().regex(/^\d{4,8}$/, 'OTP is 4 to 8 digits'),
});
export type OtpVerifyInput = z.infer<typeof otpVerifyInputSchema>;

/**
 * MSG91 OTP Widget (SecureOTPWidgetT6UF) — server-side verification.
 *
 * The mobile app sends/receives/verifies the OTP through the official MSG91
 * widget SDK (client-side) and then hands the resulting widget ACCESS TOKEN to
 * the backend. The backend validates that token directly with MSG91 using the
 * server-only Authkey, and ONLY THEN mints a WorkBridge session. A client-side
 * success flag is never sufficient.
 */
export const msg91VerifyInputSchema = z.object({
  /** Widget access-token (JWT) returned by verifyOTP (or the invisible sendOTP). */
  accessToken: z.string().min(20).max(4096),
});
export type Msg91VerifyInput = z.infer<typeof msg91VerifyInputSchema>;

export const tokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  tokenType: z.literal('Bearer'),
  /** access-token lifetime in seconds (~900) */
  expiresInSec: z.number().int().positive(),
});

export const accountSummarySchema = z.object({
  publicId: publicIdSchema,
  /** NULL for a fresh login until role selection completes (§11.1 onboarding) */
  role: roleSchema.nullable(),
  status: accountStatusSchema,
  phoneMasked: z.string(), // never echo full phone in responses beyond self
  /** first login → client routes to role/profile completion */
  isNewAccount: z.boolean(),
  profileCompletePct: z.number().int().min(0).max(100),
  kycStatus: z.enum(['NONE', 'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED']),
});
export type AccountSummary = z.infer<typeof accountSummarySchema>;

export const otpVerifyOutputSchema = tokenPairSchema.extend({
  account: accountSummarySchema,
});
export type OtpVerifyOutput = z.infer<typeof otpVerifyOutputSchema>;

export const refreshInputSchema = z.object({
  refreshToken: z.string().min(20),
});
export type RefreshInput = z.infer<typeof refreshInputSchema>;

export const refreshOutputSchema = tokenPairSchema.extend({
  /** rotation — client MUST replace stored refresh token */
  rotated: z.literal(true),
});
export type RefreshOutput = z.infer<typeof refreshOutputSchema>;

export const logoutInputSchema = z.object({
  refreshToken: z.string().min(20).optional(), // omitted ⇒ revoke current session only
  allDevices: z.boolean().default(false),
});

export const sessionDtoSchema = z.object({
  publicId: publicIdSchema,
  userAgent: z.string().nullish(),
  issuedAt: z.string().datetime(),
  lastUsedAt: z.string().datetime().nullish(),
  current: z.boolean(), // this session?
});
export type SessionDto = z.infer<typeof sessionDtoSchema>;

export const otpRequestErrors = ['OTP_COOLDOWN', 'RATE_LIMITED', 'SMS_QUOTA_EXCEEDED', 'VALIDATION_FAILED'] as const;
export const otpVerifyErrors = ['OTP_INVALID', 'OTP_EXPIRED', 'OTP_MAX_ATTEMPTS', 'NOT_FOUND'] as const;
export const msg91VerifyErrors = [
  'MSG91_VERIFY_FAILED',
  'TOKEN_INVALID',
  'RATE_LIMITED',
  'SERVICE_UNAVAILABLE',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_CLOSED',
] as const;
export const refreshErrors = ['TOKEN_INVALID', 'REFRESH_TOKEN_REUSED', 'ACCOUNT_SUSPENDED', 'ACCOUNT_CLOSED'] as const;
