export interface Msg91VerifiedUser {
    identifier: string;
}
export interface Msg91VerifierPort {
    verifyAccessToken(accessToken: string): Promise<Msg91VerifiedUser>;
}
export declare const MSG91_VERIFIER: unique symbol;
export interface Msg91VerifierOpts {
    authkey: string;
    baseUrl: string;
}
export declare class Msg91WidgetVerifier implements Msg91VerifierPort {
    private readonly opts;
    private readonly logger;
    constructor(opts: Msg91VerifierOpts);
    verifyAccessToken(accessToken: string): Promise<Msg91VerifiedUser>;
    private parseJson;
}
export interface Msg91WidgetOtpPort {
    readonly configured: boolean;
    sendOtp(identifier: string): Promise<string>;
    verifyOtp(identifier: string, otp: string, reqId: string): Promise<string>;
}
export declare const MSG91_WIDGET_OTP: unique symbol;
export declare class Msg91WidgetOtpClient implements Msg91WidgetOtpPort {
    private readonly opts;
    private readonly logger;
    constructor(opts: {
        authkey: string;
        widgetId: string;
        tokenAuth: string;
        baseUrl: string;
        origin: string;
        timeoutMs: number;
    });
    get configured(): boolean;
    sendOtp(identifier: string): Promise<string>;
    verifyOtp(identifier: string, otp: string, reqId: string): Promise<string>;
    private call;
}
