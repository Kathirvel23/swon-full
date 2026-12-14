declare const _default: () => {
    port: number;
    nodeEnv: string;
    corsOrigins: string[];
    apiVersion: string;
    auth: {
        accessSecret: string;
        accessTtlSec: number;
        refreshTtlDays: number;
    };
    otp: {
        cooldownSec: number;
        ttlSec: number;
        maxAttempts: number;
        length: number;
        sim: boolean;
    };
    kyc: {
        idSecret: string;
        maxBytes: number;
        maxAttempts: number;
        consentVersion: string;
        rate: {
            enabled: boolean;
            windowSec: number;
            limits: {
                create: number;
                ticket: number;
                upload: number;
                submit: number;
            };
            trustProxy: boolean;
        };
    };
    admin: {
        phones: string[];
        recoveryCode: string;
        consoleSecret: string;
        loginUser: string;
        loginPassword: string;
    };
    msg91: {
        authkey: string;
        widgetId: string;
        widgetToken: string;
        widgetBaseUrl: string;
        baseUrl: string;
        otpTemplateId: string;
        useDefaultTemplate: boolean;
        smsBaseUrl: string;
        whatsappNumber: string;
        whatsappTemplate: string;
        whatsappLang: string;
        whatsappNamespace: string;
        whatsappBaseUrl: string;
    };
    payments: {
        provider: string;
        webhookSecret: string;
        razorpay: {
            keyId: string;
            keySecret: string;
            webhookSecret: string;
            accountNumber: string;
            baseUrl: string;
            callbackUrl: string;
        };
        mockEnabled: boolean;
        checkoutBaseUrl: string;
        payoutsEnabled: boolean;
        payoutMaxPaise: number;
        payoutDailyMaxPaise: number;
        payoutWorkerEnabled: boolean;
        payoutWorkerIntervalMs: number;
    };
    finance: {
        adjustmentApprovalThresholdPaise: number;
        adjustmentMaxPaise: number;
        integrityCronHint: string;
    };
};
export default _default;
