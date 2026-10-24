import { describe, expect, it } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import {
  assertCanCreate,
  assertDecidable,
  assertSubmittable,
  decryptIdNumber,
  docRules,
  encryptIdNumber,
  gateAllows,
  idNumberHmac,
  maskIdNumber,
  normalizeId,
  sniffImageType,
} from '../kyc.domain.js';

/**
 * RED-first unit tests for the KYC domain (M5 state machine, §36a #9/#10
 * CONFIRMED, contracts kyc.ts). Pure rules only — no DB, no HTTP.
 */

const SECRET = 'test-secret-0123456789abcdef0123456789abcdef';

const code = (fn: () => unknown): string => {
  try {
    fn();
    return 'NO_ERROR';
  } catch (e) {
    return e instanceof ApiError ? e.code : `UNEXPECTED:${String(e)}`;
  }
};

describe('kyc.domain — id handling (#9: PAN/VOTER/DRIVING/PASSPORT)', () => {
  it('normalizeId trims, uppercases, strips spaces', () => {
    expect(normalizeId(' abcde 1234f ')).toBe('ABCDE1234F');
  });

  it('maskIdNumber matches the contracts example (tail visible, short ids fully masked)', () => {
    expect(maskIdNumber('ABCDE1234F')).toBe('XXXXX1234F');
    expect(maskIdNumber('A123')).toBe('XXXX'); // min length → fully masked
  });

  it('hmac is deterministic per secret and differs across secrets', () => {
    expect(idNumberHmac('ABCDE1234F', SECRET)).toBe(idNumberHmac('ABCDE1234F', SECRET));
    expect(idNumberHmac('ABCDE1234F', SECRET)).not.toBe(idNumberHmac('ABCDE1234F', `${SECRET}x`));
    expect(idNumberHmac('ABCDE1234F', SECRET)).toHaveLength(64); // sha256 hex
  });

  it('encrypt/decrypt round-trips (app-layer encryption at rest, §20)', () => {
    const enc = encryptIdNumber('ABCDE1234F', SECRET);
    expect(enc).toBeInstanceOf(Uint8Array);
    expect(decryptIdNumber(Buffer.from(enc), SECRET)).toBe('ABCDE1234F');
    expect(() => decryptIdNumber(Buffer.from(enc), 'wrong-secret-wrong-secret-wrong!!')).toThrow();
  });
});

describe('kyc.domain — M5 transitions (K0 create gate)', () => {
  it('K0: no submission → create allowed', () => {
    expect(assertCanCreate(null, 0, 3)).toBe('DRAFT');
  });

  it('K0: active DRAFT/SUBMITTED/UNDER_REVIEW → KYC_SUBMISSION_ACTIVE', () => {
    expect(code(() => assertCanCreate('DRAFT', 1, 3))).toBe('KYC_SUBMISSION_ACTIVE');
    expect(code(() => assertCanCreate('SUBMITTED', 1, 3))).toBe('KYC_SUBMISSION_ACTIVE');
    expect(code(() => assertCanCreate('UNDER_REVIEW', 1, 3))).toBe('KYC_SUBMISSION_ACTIVE');
  });

  it('K0: VERIFIED is terminal → STATE_INVALID (correction = sanction path)', () => {
    expect(code(() => assertCanCreate('VERIFIED', 1, 3))).toBe('STATE_INVALID');
  });

  it('K5: REJECTED → resubmit allowed until the attempt cap', () => {
    expect(assertCanCreate('REJECTED', 2, 3)).toBe('DRAFT');
    expect(code(() => assertCanCreate('REJECTED', 3, 3))).toBe('KYC_ATTEMPT_CAP');
  });
});

describe('kyc.domain — K1 submit gate', () => {
  const happy = { docCount: 2, consentGranted: true, attempts: 1, maxAttempts: 3 };

  it('happy path → SUBMITTED', () => {
    expect(assertSubmittable({ status: 'DRAFT', ...happy })).toBe('SUBMITTED');
  });

  it('no documents → DOCUMENT_REQUIRED', () => {
    expect(code(() => assertSubmittable({ status: 'DRAFT', ...happy, docCount: 0 }))).toBe('DOCUMENT_REQUIRED');
  });

  it('missing consent → VALIDATION_FAILED', () => {
    expect(code(() => assertSubmittable({ status: 'DRAFT', ...happy, consentGranted: false }))).toBe('VALIDATION_FAILED');
  });

  it('not DRAFT → KYC_SUBMISSION_ACTIVE', () => {
    expect(code(() => assertSubmittable({ status: 'SUBMITTED', ...happy }))).toBe('KYC_SUBMISSION_ACTIVE');
  });

  it('attempt cap exceeded → KYC_ATTEMPT_CAP', () => {
    expect(code(() => assertSubmittable({ status: 'DRAFT', ...happy, attempts: 4 }))).toBe('KYC_ATTEMPT_CAP');
  });
});

describe('kyc.domain — K3/K4 decide gate', () => {
  it('UNDER_REVIEW + verified attestation → VERIFIED', () => {
    expect(assertDecidable('UNDER_REVIEW', { decision: 'VERIFIED', idNumberMatched: true })).toBe('VERIFIED');
  });

  it('SUBMITTED (admin picked straight into decision) is also decidable', () => {
    expect(assertDecidable('SUBMITTED', { decision: 'VERIFIED', idNumberMatched: true })).toBe('VERIFIED');
  });

  it('REJECTED requires a reason ≥5 chars', () => {
    expect(code(() => assertDecidable('UNDER_REVIEW', { decision: 'REJECTED', idNumberMatched: true }))).toBe('VALIDATION_FAILED');
    expect(code(() => assertDecidable('UNDER_REVIEW', { decision: 'REJECTED', reason: 'blur', idNumberMatched: true }))).toBe('VALIDATION_FAILED');
    expect(assertDecidable('UNDER_REVIEW', { decision: 'REJECTED', reason: 'Photo does not match ID', idNumberMatched: true })).toBe('REJECTED');
  });

  it('VERIFIED requires the idNumberMatched attestation', () => {
    expect(code(() => assertDecidable('UNDER_REVIEW', { decision: 'VERIFIED', idNumberMatched: false }))).toBe('VALIDATION_FAILED');
  });

  it('DRAFT/VERIFIED/REJECTED are not decidable → STATE_INVALID', () => {
    expect(code(() => assertDecidable('DRAFT', { decision: 'VERIFIED', idNumberMatched: true }))).toBe('STATE_INVALID');
    expect(code(() => assertDecidable('VERIFIED', { decision: 'VERIFIED', idNumberMatched: true }))).toBe('STATE_INVALID');
    expect(code(() => assertDecidable('REJECTED', { decision: 'VERIFIED', idNumberMatched: true }))).toBe('STATE_INVALID');
  });
});

describe('kyc.domain — #10 gate policy (CONFIRMED: verify to hire / to publish)', () => {
  it('VERIFIED unlocks both gates', () => {
    expect(gateAllows('VERIFIED', 'HIRE')).toBe(true);
    expect(gateAllows('VERIFIED', 'PUBLISH')).toBe(true);
  });

  it('everything else (NONE/DRAFT/SUBMITTED/UNDER_REVIEW/REJECTED/null) blocks both', () => {
    for (const s of [null, 'NONE', 'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REJECTED']) {
      expect(gateAllows(s, 'HIRE')).toBe(false);
      expect(gateAllows(s, 'PUBLISH')).toBe(false);
    }
  });
});

describe('kyc.domain — document rules (K1 guard)', () => {
  const max = 5 * 1024 * 1024;
  const PNG_1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const JPEG_MIN = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01]);
  const WEBP_MIN = Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 ', 'latin1');
  const TEXT = Buffer.from('not-an-image');
  const PDF = Buffer.from('%PDF-1.4 fake document');

  it('sniffs JPEG/PNG/WEBP from real bytes', () => {
    expect(sniffImageType(JPEG_MIN)).toBe('image/jpeg');
    expect(sniffImageType(PNG_1x1)).toBe('image/png');
    expect(sniffImageType(WEBP_MIN)).toBe('image/webp');
  });

  it('rejects non-image, corrupt and empty bytes', () => {
    expect(sniffImageType(TEXT)).toBeNull();
    expect(sniffImageType(PDF)).toBeNull();
    expect(sniffImageType(Buffer.alloc(0))).toBeNull();
    // PNG with a truncated IHDR (dims cut off at byte 20) → not decodable
    expect(sniffImageType(PNG_1x1.subarray(0, 20))).toBeNull();
    // WEBP fourCC missing → reject despite RIFF+WEBP framing
    expect(sniffImageType(Buffer.from('RIFF\x00\x00\x00\x00WEBPXXXX', 'latin1'))).toBeNull();
  });

  it('valid images within the cap pass and return the canonical MIME', () => {
    expect(docRules(PNG_1x1, max, 'image/png')).toBe('image/png');
    expect(docRules(JPEG_MIN, max, 'image/jpeg')).toBe('image/jpeg');
    expect(docRules(WEBP_MIN, max, undefined)).toBe('image/webp');
  });

  it('empty file → FILE_TYPE_NOT_ALLOWED', () => {
    expect(code(() => docRules(Buffer.alloc(0), max, 'image/jpeg'))).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('oversized → FILE_TOO_LARGE', () => {
    const big = Buffer.concat([JPEG_MIN, Buffer.alloc(1024)]);
    expect(code(() => docRules(big, 512, 'image/jpeg'))).toBe('FILE_TOO_LARGE');
  });

  it('claimed MIME that does not match the bytes → FILE_TYPE_NOT_ALLOWED', () => {
    expect(code(() => docRules(PNG_1x1, max, 'image/jpeg'))).toBe('FILE_TYPE_NOT_ALLOWED');
    expect(code(() => docRules(TEXT, max, 'image/png'))).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('an unsupported declared type is rejected even when bytes are a real image', () => {
    expect(code(() => docRules(PNG_1x1, max, 'application/pdf'))).toBe('FILE_TYPE_NOT_ALLOWED');
    expect(code(() => docRules(PNG_1x1, max, 'image/gif'))).toBe('FILE_TYPE_NOT_ALLOWED');
  });
});
