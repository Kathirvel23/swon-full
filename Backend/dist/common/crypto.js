import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
export const hmacish = (value, secret) => createHash('sha256').update(`${value}::${secret}`).digest('hex');
export const sha256Hex = (value) => createHash('sha256').update(value).digest('hex');
export const safeEqualHex = (a, b) => {
    const ba = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    return ba.length === bb.length && timingSafeEqual(ba, bb);
};
export const randomOtp = (length = 6) => {
    const digits = Math.min(8, Math.max(4, Math.trunc(length) || 6));
    return String(randomInt(0, 10 ** digits)).padStart(digits, '0');
};
export const randomToken = () => {
    const bytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(bytes);
    return Buffer.from(bytes).toString('base64url');
};
export const maskPhone = (phone) => {
    if (phone.length <= 6)
        return '***';
    return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 7)}${phone.slice(-4)}`;
};
export const maskPhoneDisplay = (phone) => {
    const digits = phone.replace(/\D/g, '');
    const national = digits.length > 10 ? digits.slice(-10) : digits;
    if (national.length !== 10)
        return maskPhone(phone);
    return `+91 ${national[0]}${'*'.repeat(7)}${national.slice(-2)}`;
};
//# sourceMappingURL=crypto.js.map