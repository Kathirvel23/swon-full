export declare const hmacish: (value: string, secret: string) => string;
export declare const sha256Hex: (value: string) => string;
export declare const safeEqualHex: (a: string, b: string) => boolean;
export declare const randomOtp: (length?: number) => string;
export declare const randomToken: () => string;
export declare const maskPhone: (phone: string) => string;
export declare const maskPhoneDisplay: (phone: string) => string;
