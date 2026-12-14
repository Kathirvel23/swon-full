/**
 * Environment configuration with fail-fast validation (architecture §30).
 * Invalid or missing values crash boot with a clear message — never a silent
 * default that only bites production. Secrets are read from env only.
 */
export default () => {
  const portRaw = process.env.PORT ?? '3000';
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${portRaw}" — expected an integer between 1 and 65535`);
  }

  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const allowedEnvs = ['development', 'staging', 'production', 'test'];
  if (!allowedEnvs.includes(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV "${nodeEnv}" — expected one of: ${allowedEnvs.join(', ')}`);
  }

  const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:8081,http://localhost:8080')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  // Access-token signing secret — fail-fast, no silent default (§30).
  const accessSecret = process.env.JWT_ACCESS_SECRET ?? '';
  if (accessSecret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET missing or too short — generate: openssl rand -hex 32');
  }

  const intEnv = (name: string, fallback: number): number => {
    const raw = process.env[name];
    if (raw === undefined || raw === '') return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`Invalid ${name} "${raw}" — expected a non-negative integer`);
    }
    return value;
  };

  const boolEnv = (name: string, fallback: boolean): boolean => {
    const raw = process.env[name];
    if (raw === undefined || raw === '') return fallback;
    return raw.toLowerCase() === 'true' || raw === '1';
  };

  // Simulated OTP: codes surface in logs/responses outside production only.
  const otpSim = nodeEnv !== 'production' && (process.env.OTP_SIM ?? 'true') !== 'false';

  // KYC identity encryption + dedupe-hash key (§20) — fail-fast like the JWT secret.
  const kycIdSecret = process.env.KYC_ID_SECRET ?? '';
  if (kycIdSecret.length < 32) {
    throw new Error('KYC_ID_SECRET missing or too short — generate: openssl rand -hex 32');
  }

  // Server-side admin grant (#4 CONFIRMED): OTP from these phones ⇒ role admin.
  const adminPhones = (process.env.ADMIN_PHONES ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  // MSG91 OTP Widget server-side verification (POST /auth/msg91/verify).
  // Optional at boot — when MSG91_AUTHKEY is empty the MSG91 route answers
  // SERVICE_UNAVAILABLE (503) rather than blocking API startup, so the rest of
  // the platform keeps running without the SMS vendor configured.
  const msg91Authkey = process.env.MSG91_AUTHKEY ?? '';
  const msg91BaseUrl = (
    process.env.MSG91_BASE_URL ?? 'https://api.msg91.com/api/v5/widget'
  ).replace(/\/+$/, '');

  // Server-side SMS channel (POST /auth/otp/request). Requires a DLT-approved
  // OTP template id from the MSG91 dashboard; without it the route fails closed
  // with SERVICE_UNAVAILABLE instead of minting an OTP nobody can receive.
  const msg91OtpTemplateId = process.env.MSG91_OTP_TEMPLATE_ID ?? '';
  const msg91SmsBaseUrl = (
    process.env.MSG91_SMS_BASE_URL ?? 'https://control.msg91.com/api/v5'
  ).replace(/\/+$/, '');

  // Phase 1 payments: mock provider only. Real credentials are Phase 2.
  // Production must never boot with the mock adapter enabled.
  //
  // Fixed 2026-10-23: an unset PAYMENT_PROVIDER used to default to 'mock',
  // which threw in production — so the API could not boot at all there (the
  // crash-loop behind the api.swon.in 502). Production now defaults to
  // 'disabled': the platform starts, and every money-moving route answers a
  // retryable 503 instead of the process dying at config load.
  const paymentProvider = (
    process.env.PAYMENT_PROVIDER ?? (nodeEnv === 'production' ? 'disabled' : 'mock')
  ).toLowerCase();
  if (paymentProvider !== 'mock' && paymentProvider !== 'disabled' && paymentProvider !== 'razorpay') {
    throw new Error(
      `PAYMENT_PROVIDER "${paymentProvider}" is not supported (mock | disabled | razorpay)`,
    );
  }
  if (nodeEnv === 'production' && paymentProvider === 'mock') {
    throw new Error(
      'PAYMENT_PROVIDER=mock is not allowed in production — configure a real adapter or leave payments disabled',
    );
  }
  const paymentWebhookSecret =
    process.env.PAYMENT_WEBHOOK_SECRET ??
    (nodeEnv === 'production' ? '' : 'mock-webhook-secret-dev-only');
  if (paymentProvider === 'mock' && paymentWebhookSecret.length < 16) {
    throw new Error('PAYMENT_WEBHOOK_SECRET must be at least 16 chars for the mock provider');
  }
  const paymentMockEnabled =
    nodeEnv !== 'production' && (process.env.PAYMENT_MOCK_ENABLED ?? 'true') !== 'false';

  // ---------------------------------------------------------------------------
  // Razorpay credentials. Validated only when the adapter is actually selected,
  // so a laptop or a staging box can run with the mock and no keys at all.
  // ---------------------------------------------------------------------------
  const razorpayKeyId = process.env.RAZORPAY_KEY_ID ?? '';
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET ?? '';
  const razorpayWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? '';
  const razorpayAccountNumber = process.env.RAZORPAY_ACCOUNT_NUMBER ?? '';
  const razorpayBaseUrl = process.env.RAZORPAY_BASE_URL ?? 'https://api.razorpay.com/v1';
  const razorpayCallbackUrl = process.env.RAZORPAY_CALLBACK_URL ?? '';
  if (paymentProvider === 'razorpay') {
    const missing = [
      ['RAZORPAY_KEY_ID', razorpayKeyId],
      ['RAZORPAY_KEY_SECRET', razorpayKeySecret],
      ['RAZORPAY_WEBHOOK_SECRET', razorpayWebhookSecret],
    ]
      .filter(([, v]) => !v)
      .map(([k]) => k);
    if (missing.length > 0) {
      throw new Error(`PAYMENT_PROVIDER=razorpay requires ${missing.join(', ')}`);
    }
    if (razorpayWebhookSecret.length < 16) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET must be at least 16 chars');
    }
    if ((process.env.PAYOUTS_ENABLED ?? 'false').toLowerCase() === 'true' && !razorpayAccountNumber) {
      // Fail closed, loudly in the log, quietly in the API: payouts stay off.
      // eslint-disable-next-line no-console
      console.warn(
        'PAYOUTS_ENABLED=true but RAZORPAY_ACCOUNT_NUMBER is empty — payouts stay disabled',
      );
    }
  }

  // ---------------------------------------------------------------------------
  // P0-4 — payout kill switch and limits.
  //
  // Every default is the closed position: a missing or malformed value can never
  // enable a transfer. Payouts also stay impossible while the provider adapter
  // is the production `disabled` placeholder, whatever the flag says.
  // ---------------------------------------------------------------------------
  const parsePositiveInt = (raw: string | undefined, fallback: number, name: string): number => {
    if (raw === undefined || raw.trim() === '') return fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n <= 0) {
      throw new Error(`${name} must be a positive integer (paise), got "${raw}"`);
    }
    return n;
  };

  const payoutsRequested = (process.env.PAYOUTS_ENABLED ?? 'false').toLowerCase() === 'true';
  const payoutsEnabled =
    payoutsRequested &&
    paymentProvider !== 'disabled' &&
    (paymentProvider !== 'razorpay' || razorpayAccountNumber.length > 0);
  const payoutMaxPaise = parsePositiveInt(process.env.PAYOUT_MAX_PAISE, 500_000, 'PAYOUT_MAX_PAISE');
  const payoutDailyMaxPaise = parsePositiveInt(
    process.env.PAYOUT_DAILY_MAX_PAISE,
    5_000_000,
    'PAYOUT_DAILY_MAX_PAISE',
  );
  const payoutWorkerEnabled = (process.env.PAYOUT_WORKER_ENABLED ?? 'true') !== 'false';
  const payoutWorkerIntervalMs = parsePositiveInt(
    process.env.PAYOUT_WORKER_INTERVAL_MS,
    5_000,
    'PAYOUT_WORKER_INTERVAL_MS',
  );
  if (payoutWorkerIntervalMs < 1_000) {
    throw new Error('PAYOUT_WORKER_INTERVAL_MS must be at least 1000 ms');
  }
  if (payoutDailyMaxPaise < payoutMaxPaise) {
    throw new Error('PAYOUT_DAILY_MAX_PAISE must be greater than or equal to PAYOUT_MAX_PAISE');
  }

  // ---------------------------------------------------------------------------
  // Phase 3 — financial operations. Thresholds are the only tunables; the
  // accounting treatment itself is code (permitted adjustment types), not config.
  // ---------------------------------------------------------------------------
  const adjustmentApprovalThresholdPaise = parsePositiveInt(
    process.env.ADJUSTMENT_APPROVAL_THRESHOLD_PAISE,
    500_000,
    'ADJUSTMENT_APPROVAL_THRESHOLD_PAISE',
  );
  const adjustmentMaxPaise = parsePositiveInt(
    process.env.ADJUSTMENT_MAX_PAISE,
    10_000_000,
    'ADJUSTMENT_MAX_PAISE',
  );
  if (adjustmentMaxPaise < adjustmentApprovalThresholdPaise) {
    throw new Error('ADJUSTMENT_MAX_PAISE must be greater than or equal to the approval threshold');
  }

  return {
    port,
    nodeEnv,
    corsOrigins,
    apiVersion: 'v1',
    auth: {
      accessSecret,
      accessTtlSec: intEnv('ACCESS_TTL_SEC', 900), // §15: ~15 min
      refreshTtlDays: intEnv('REFRESH_TTL_DAYS', 30), // §15: ~30 d, rotates
    },
    otp: {
      cooldownSec: intEnv('OTP_COOLDOWN_SEC', 60), // SEED platform_config
      ttlSec: intEnv('OTP_TTL_SEC', 120),
      maxAttempts: intEnv('OTP_MAX_ATTEMPTS', 5),
      // MSG91 plans/templates are registered for a fixed length (4 or 6);
      // the generated code must match the template or the carrier drops it.
      length: Math.min(8, Math.max(4, intEnv('OTP_LENGTH', 6))),
      sim: otpSim,
    },
    kyc: {
      idSecret: kycIdSecret,
      maxBytes: intEnv('KYC_MAX_BYTES', 5 * 1024 * 1024),
      maxAttempts: intEnv('KYC_MAX_ATTEMPTS', 3), // M5 attempt cap (K1/K5)
      consentVersion: process.env.KYC_CONSENT_VERSION ?? '2026-09-v1',
      // Per-process KYC endpoint limits (§23). Single-instance topology;
      // set KYC_RATE_TRUST_PROXY=true when behind a reverse proxy so the
      // client IP (x-forwarded-for) is used, not the gateway address.
      rate: {
        enabled: boolEnv('KYC_RATE_LIMIT_ENABLED', true),
        windowSec: intEnv('KYC_RATE_WINDOW_SEC', 60),
        limits: {
          create: intEnv('KYC_RATE_CREATE', 10),
          ticket: intEnv('KYC_RATE_TICKET', 20),
          upload: intEnv('KYC_RATE_UPLOAD', 30),
          submit: intEnv('KYC_RATE_SUBMIT', 10),
        },
        trustProxy: boolEnv('KYC_RATE_TRUST_PROXY', false),
      },
    },
    admin: {
      phones: adminPhones,
      /**
       * Break-glass only: when the SMS/WhatsApp channel is down, an ADMIN_PHONES
       * number can complete login with this code instead of an SMS OTP. Empty
       * string disables the path entirely.
       */
      recoveryCode: (process.env.ADMIN_RECOVERY_CODE ?? '').trim(),
      /**
       * Console sign-in gate: nginx injects this shared secret on `/api/` only
       * after the browser has passed HTTP basic auth on admin.swon.in, so the
       * console opens with the password the operator already knows when the
       * SMS channel is down. Empty string disables the entry point.
       */
      consoleSecret: (process.env.ADMIN_CONSOLE_SECRET ?? '').trim(),
      /** Username + password for the admin console sign-in dialog (admin.swon.in). */
      loginUser: (process.env.ADMIN_LOGIN_USER ?? 'admin').trim(),
      loginPassword: (process.env.ADMIN_LOGIN_PASSWORD ?? '').trim(),
    },
    msg91: {
      authkey: msg91Authkey,
      /** OTP widget (WhatsApp channel) — same credentials the mobile app ships. */
      widgetId: (process.env.MSG91_WIDGET_ID ?? '').trim(),
      widgetToken: (process.env.MSG91_WIDGET_TOKEN ?? '').trim(),
      widgetBaseUrl: process.env.MSG91_WIDGET_BASE_URL ?? 'https://control.msg91.com/api/v5/widget',
      baseUrl: msg91BaseUrl,
      otpTemplateId: msg91OtpTemplateId,
      useDefaultTemplate: (process.env.MSG91_USE_DEFAULT_TEMPLATE ?? 'false').toLowerCase() === 'true',
      smsBaseUrl: msg91SmsBaseUrl,
      /**
       * WhatsApp OTP (admin console): MSG91 "send WhatsApp template" API.
       * Needs an approved template whose first body variable ({{1}}) is the
       * code, and the WhatsApp sender number registered on the MSG91 account.
       */
      whatsappNumber: (process.env.MSG91_WA_NUMBER ?? '').trim(),
      whatsappTemplate: (process.env.MSG91_WA_TEMPLATE ?? '').trim(),
      whatsappLang: (process.env.MSG91_WA_LANG ?? 'en').trim(),
      whatsappNamespace: (process.env.MSG91_WA_NAMESPACE ?? '').trim(),
      whatsappBaseUrl: (process.env.MSG91_WA_BASE_URL ?? 'https://control.msg91.com/api/v5').replace(/\/+$/, ''),
    },
    payments: {
      provider: paymentProvider,
      webhookSecret: paymentProvider === 'razorpay' ? razorpayWebhookSecret : paymentWebhookSecret,
      razorpay: {
        keyId: razorpayKeyId,
        keySecret: razorpayKeySecret,
        webhookSecret: razorpayWebhookSecret,
        accountNumber: razorpayAccountNumber,
        baseUrl: razorpayBaseUrl,
        callbackUrl: razorpayCallbackUrl,
      },
      mockEnabled: paymentMockEnabled,
      checkoutBaseUrl: process.env.PAYMENT_CHECKOUT_BASE_URL ?? 'https://mock.payments.local',
      // P0-4 payout safety (see the block above for the fail-closed rules)
      payoutsEnabled,
      payoutMaxPaise,
      payoutDailyMaxPaise,
      payoutWorkerEnabled,
      payoutWorkerIntervalMs,
    },
    finance: {
      adjustmentApprovalThresholdPaise,
      adjustmentMaxPaise,
      integrityCronHint: process.env.LEDGER_INTEGRITY_CRON ?? '15 2 * * * (IST)',
    },
  };
};
