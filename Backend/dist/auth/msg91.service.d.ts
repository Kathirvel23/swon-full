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
