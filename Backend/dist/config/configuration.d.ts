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
    };
    msg91: {
        authkey: string;
        baseUrl: string;
    };
    payments: {
        provider: string;
        webhookSecret: string;
        mockEnabled: boolean;
        checkoutBaseUrl: string;
    };
};
export default _default;
