import { PrismaService } from '../prisma/prisma.service.js';
export interface SmsPort {
    sendOtp(phone: string, code: string): Promise<void>;
}
export declare const SMS_PORT: unique symbol;
export declare class DevSmsAdapter implements SmsPort {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    sendOtp(phone: string, _code: string): Promise<void>;
}
export declare class Msg91SmsAdapter implements SmsPort {
    private readonly prisma;
    private readonly opts;
    private readonly logger;
    constructor(prisma: PrismaService, opts: {
        authkey: string;
        templateId: string;
        useDefaultTemplate?: boolean;
        widgetId?: string;
        widgetToken?: string;
        widgetBaseUrl?: string;
        baseUrl: string;
        timeoutMs: number;
    });
    get configured(): boolean;
    sendOtp(phone: string, code: string): Promise<void>;
}
