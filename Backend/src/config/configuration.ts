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
  if (paymentProvider !== 'mock' && paymentProvider !== 'disabled') {
    throw new Error(
      `PAYMENT_PROVIDER "${paymentProvider}" is not supported (mock | disabled; Phase 2 registers the real adapters)`,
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
    admin: { phones: adminPhones },
    msg91: { authkey: msg91Authkey, baseUrl: msg91BaseUrl },
    payments: {
      provider: paymentProvider,
      webhookSecret: paymentWebhookSecret,
      mockEnabled: paymentMockEnabled,
      checkoutBaseUrl: process.env.PAYMENT_CHECKOUT_BASE_URL ?? 'https://mock.payments.local',
    },
  };
};
