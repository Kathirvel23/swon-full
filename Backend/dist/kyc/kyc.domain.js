import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import { ApiError } from '../common/api-error.js';
export function normalizeId(raw) {
    return raw.trim().replace(/\s+/g, '').toUpperCase();
}
export function maskIdNumber(id) {
    const clean = normalizeId(id);
    if (clean.length <= 5)
        return 'X'.repeat(clean.length);
    return 'X'.repeat(clean.length - 5) + clean.slice(-5);
}
export function idNumberHmac(id, secret) {
    return createHmac('sha256', secret).update(normalizeId(id)).digest('hex');
}
function keyFor(secret) {
    return createHash('sha256').update(secret).digest();
}
export function encryptIdNumber(id, secret) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', keyFor(secret), iv);
    const ct = Buffer.concat([cipher.update(normalizeId(id), 'utf8'), cipher.final()]);
    const raw = Buffer.concat([iv, cipher.getAuthTag(), ct]);
    const out = new Uint8Array(raw.length);
    out.set(raw);
    return out;
}
export function decryptIdNumber(blob, secret) {
    const iv = blob.subarray(0, 12);
    const tag = blob.subarray(12, 28);
    const ct = blob.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', keyFor(secret), iv);
    decipher.setAuthTag(tag);
    try {
        return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
    }
    catch {
        throw new ApiError('VALIDATION_FAILED', 'Stored identity number cannot be decrypted');
    }
}
export function assertCanCreate(current, attempts, maxAttempts) {
    if (current === null)
        return 'DRAFT';
    if (current === 'VERIFIED') {
        throw new ApiError('STATE_INVALID', 'Account already verified — corrections go through support');
    }
    if (current === 'REJECTED') {
        if (attempts >= maxAttempts) {
            throw new ApiError('KYC_ATTEMPT_CAP', `Verification attempts used (${maxAttempts}) — contact support`);
        }
        return 'DRAFT';
    }
    throw new ApiError('KYC_SUBMISSION_ACTIVE', 'A verification is already in progress');
}
export function assertSubmittable(input) {
    if (input.status !== 'DRAFT') {
        throw new ApiError('KYC_SUBMISSION_ACTIVE', 'Submission is not editable in its current state');
    }
    if (input.attempts > input.maxAttempts) {
        throw new ApiError('KYC_ATTEMPT_CAP', `Verification attempts used (${input.maxAttempts}) — contact support`);
    }
    if (input.docCount < 1) {
        throw new ApiError('DOCUMENT_REQUIRED', 'Upload at least one identity document before submitting');
    }
    if (!input.consentGranted) {
        throw new ApiError('VALIDATION_FAILED', 'Consent to the verification terms is required');
    }
    return 'SUBMITTED';
}
export function assertPicks(status) {
    if (status !== 'SUBMITTED') {
        throw new ApiError('STATE_INVALID', `Cannot start review from ${status}`);
    }
    return 'UNDER_REVIEW';
}
export function assertDecidable(status, input) {
    if (status !== 'SUBMITTED' && status !== 'UNDER_REVIEW') {
        throw new ApiError('STATE_INVALID', `Cannot decide a submission in ${status}`);
    }
    if (input.decision === 'VERIFIED') {
        if (input.idNumberMatched !== true) {
            throw new ApiError('VALIDATION_FAILED', 'Confirm you viewed the documents and the number matches');
        }
        return 'VERIFIED';
    }
    if (!input.reason || input.reason.trim().length < 5) {
        throw new ApiError('VALIDATION_FAILED', 'Rejection reason (≥5 chars) is required');
    }
    return 'REJECTED';
}
export function gateAllows(kycStatus, _gate) {
    return kycStatus === 'VERIFIED';
}
const JPEG_SIG = [0xff, 0xd8, 0xff];
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_IMAGE_DIMENSION = 20000;
export function sniffImageType(buffer) {
    if (!buffer || buffer.length < 12)
        return null;
    const b = buffer;
    if (b[0] === JPEG_SIG[0] && b[1] === JPEG_SIG[1] && b[2] === JPEG_SIG[2])
        return 'image/jpeg';
    if (PNG_SIG.every((byte, i) => b[i] === byte)) {
        if (b.length < 24)
            return null;
        if (b.toString('latin1', 12, 16) !== 'IHDR')
            return null;
        const width = b.readUInt32BE(16);
        const height = b.readUInt32BE(20);
        if (width === 0 || height === 0 || width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
            return null;
        }
        return 'image/png';
    }
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
        const fourcc = b.toString('latin1', 12, 16);
        if (fourcc !== 'VP8 ' && fourcc !== 'VP8L' && fourcc !== 'VP8X')
            return null;
        return 'image/webp';
    }
    return null;
}
export function docRules(buffer, maxBytes, claimedMime) {
    if (!buffer || buffer.length === 0) {
        throw new ApiError('FILE_TYPE_NOT_ALLOWED', 'Empty or unreadable image file');
    }
    if (buffer.length > maxBytes) {
        throw new ApiError('FILE_TOO_LARGE', `File exceeds ${Math.round(maxBytes / (1024 * 1024))} MB`);
    }
    const mime = sniffImageType(buffer);
    if (!mime) {
        throw new ApiError('FILE_TYPE_NOT_ALLOWED', 'Only JPEG, PNG or WEBP images are accepted');
    }
    if (claimedMime) {
        const claim = claimedMime.toLowerCase();
        const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
        if (!allowed.has(claim)) {
            throw new ApiError('FILE_TYPE_NOT_ALLOWED', 'Declared file type is not supported');
        }
        if (claim !== mime) {
            throw new ApiError('FILE_TYPE_NOT_ALLOWED', 'File content does not match its declared type');
        }
    }
    return mime;
}
//# sourceMappingURL=kyc.domain.js.map