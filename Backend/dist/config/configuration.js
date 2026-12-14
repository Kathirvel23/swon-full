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
    const accessSecret = process.env.JWT_ACCESS_SECRET ?? '';
    if (accessSecret.length < 32) {
        throw new Error('JWT_ACCESS_SECRET missing or too short — generate: openssl rand -hex 32');
    }
    const intEnv = (name, fallback) => {
        const raw = process.env[name];
        if (raw === undefined || raw === '')
            return fallback;
        const value = Number(raw);
        if (!Number.isInteger(value) || value < 0) {
            throw new Error(`Invalid ${name} "${raw}" — expected a non-negative integer`);
        }
        return value;
    };
    const boolEnv = (name, fallback) => {
        const raw = process.env[name];
        if (raw === undefined || raw === '')
            return fallback;
        return raw.toLowerCase() === 'true' || raw === '1';
    };
    const otpSim = nodeEnv !== 'production' && (process.env.OTP_SIM ?? 'true') !== 'false';
    const kycIdSecret = process.env.KYC_ID_SECRET ?? '';
    if (kycIdSecret.length < 32) {
        throw new Error('KYC_ID_SECRET missing or too short — generate: openssl rand -hex 32');
    }
    const adminPhones = (process.env.ADMIN_PHONES ?? '')
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
    const msg91Authkey = process.env.MSG91_AUTHKEY ?? '';
    const msg91BaseUrl = (process.env.MSG91_BASE_URL ?? 'https://api.msg91.com/api/v5/widget').replace(/\/+$/, '');
    const msg91OtpTemplateId = process.env.MSG91_OTP_TEMPLATE_ID ?? '';
    const msg91SmsBaseUrl = (process.env.MSG91_SMS_BASE_URL ?? 'https://control.msg91.com/api/v5').replace(/\/+$/, '');
    const paymentProvider = (process.env.PAYMENT_PROVIDER ?? (nodeEnv === 'production' ? 'disabled' : 'mock')).toLowerCase();
    if (paymentProvider !== 'mock' && paymentProvider !== 'disabled' && paymentProvider !== 'razorpay') {
        throw new Error(`PAYMENT_PROVIDER "${paymentProvider}" is not supported (mock | disabled | razorpay)`);
    }
    if (nodeEnv === 'production' && paymentProvider === 'mock') {
        throw new Error('PAYMENT_PROVIDER=mock is not allowed in production — configure a real adapter or leave payments disabled');
    }
    const paymentWebhookSecret = process.env.PAYMENT_WEBHOOK_SECRET ??
        (nodeEnv === 'production' ? '' : 'mock-webhook-secret-dev-only');
    if (paymentProvider === 'mock' && paymentWebhookSecret.length < 16) {
        throw new Error('PAYMENT_WEBHOOK_SECRET must be at least 16 chars for the mock provider');
    }
    const paymentMockEnabled = nodeEnv !== 'production' && (process.env.PAYMENT_MOCK_ENABLED ?? 'true') !== 'false';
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
            console.warn('PAYOUTS_ENABLED=true but RAZORPAY_ACCOUNT_NUMBER is empty — payouts stay disabled');
        }
    }
    const parsePositiveInt = (raw, fallback, name) => {
        if (raw === undefined || raw.trim() === '')
            return fallback;
        const n = Number(raw);
        if (!Number.isInteger(n) || n <= 0) {
            throw new Error(`${name} must be a positive integer (paise), got "${raw}"`);
        }
        return n;
    };
    const payoutsRequested = (process.env.PAYOUTS_ENABLED ?? 'false').toLowerCase() === 'true';
    const payoutsEnabled = payoutsRequested &&
        paymentProvider !== 'disabled' &&
        (paymentProvider !== 'razorpay' || razorpayAccountNumber.length > 0);
    const payoutMaxPaise = parsePositiveInt(process.env.PAYOUT_MAX_PAISE, 500_000, 'PAYOUT_MAX_PAISE');
    const payoutDailyMaxPaise = parsePositiveInt(process.env.PAYOUT_DAILY_MAX_PAISE, 5_000_000, 'PAYOUT_DAILY_MAX_PAISE');
    const payoutWorkerEnabled = (process.env.PAYOUT_WORKER_ENABLED ?? 'true') !== 'false';
    const payoutWorkerIntervalMs = parsePositiveInt(process.env.PAYOUT_WORKER_INTERVAL_MS, 5_000, 'PAYOUT_WORKER_INTERVAL_MS');
    if (payoutWorkerIntervalMs < 1_000) {
        throw new Error('PAYOUT_WORKER_INTERVAL_MS must be at least 1000 ms');
    }
    if (payoutDailyMaxPaise < payoutMaxPaise) {
        throw new Error('PAYOUT_DAILY_MAX_PAISE must be greater than or equal to PAYOUT_MAX_PAISE');
    }
    const adjustmentApprovalThresholdPaise = parsePositiveInt(process.env.ADJUSTMENT_APPROVAL_THRESHOLD_PAISE, 500_000, 'ADJUSTMENT_APPROVAL_THRESHOLD_PAISE');
    const adjustmentMaxPaise = parsePositiveInt(process.env.ADJUSTMENT_MAX_PAISE, 10_000_000, 'ADJUSTMENT_MAX_PAISE');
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
            accessTtlSec: intEnv('ACCESS_TTL_SEC', 900),
            refreshTtlDays: intEnv('REFRESH_TTL_DAYS', 30),
        },
        otp: {
            cooldownSec: intEnv('OTP_COOLDOWN_SEC', 60),
            ttlSec: intEnv('OTP_TTL_SEC', 120),
            maxAttempts: intEnv('OTP_MAX_ATTEMPTS', 5),
            length: Math.min(8, Math.max(4, intEnv('OTP_LENGTH', 6))),
            sim: otpSim,
        },
        kyc: {
            idSecret: kycIdSecret,
            maxBytes: intEnv('KYC_MAX_BYTES', 5 * 1024 * 1024),
            maxAttempts: intEnv('KYC_MAX_ATTEMPTS', 3),
            consentVersion: process.env.KYC_CONSENT_VERSION ?? '2026-09-v1',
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
            recoveryCode: (process.env.ADMIN_RECOVERY_CODE ?? '').trim(),
            consoleSecret: (process.env.ADMIN_CONSOLE_SECRET ?? '').trim(),
            loginUser: (process.env.ADMIN_LOGIN_USER ?? 'admin').trim(),
            loginPassword: (process.env.ADMIN_LOGIN_PASSWORD ?? '').trim(),
        },
        msg91: {
            authkey: msg91Authkey,
            widgetId: (process.env.MSG91_WIDGET_ID ?? '').trim(),
            widgetToken: (process.env.MSG91_WIDGET_TOKEN ?? '').trim(),
            widgetBaseUrl: process.env.MSG91_WIDGET_BASE_URL ?? 'https://control.msg91.com/api/v5/widget',
            baseUrl: msg91BaseUrl,
            otpTemplateId: msg91OtpTemplateId,
            useDefaultTemplate: (process.env.MSG91_USE_DEFAULT_TEMPLATE ?? 'false').toLowerCase() === 'true',
            smsBaseUrl: msg91SmsBaseUrl,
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
//# sourceMappingURL=configuration.js.map