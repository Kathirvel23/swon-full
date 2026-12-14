import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../common/api-error.js';
import { encryptIdNumber } from '../../kyc/kyc.domain.js';
import { EmployerVerificationService } from '../employer-verification.service.js';

/**
 * The verify-to-hire gate is the thing that must not silently pass, so these
 * tests pin the two server-side decisions:
 *   - canHire is true only when BOTH checks are VERIFIED;
 *   - nothing becomes VERIFIED without an explicit admin decision.
 */

const PROFILE = {
  id: 7n,
  publicId: 'ep_1',
  orgName: 'Sri Balaji Builders',
  verificationStatus: 'UNVERIFIED',
};

// The masked ID is derived from the encrypted column (same path as the worker
// KYC screen), so the fixture carries real ciphertext + a config stub.
const KYC_SECRET = 'unit-kyc-secret-0123456789abcdef0123456789ab';
const kycRow = (status: string) => ({
  publicId: 'kyc_1',
  status,
  idType: 'PAN',
  idNumberEnc: encryptIdNumber('ABCDE1234F', KYC_SECRET),
});
const config = { get: (key: string) => (key === 'kyc.idSecret' ? KYC_SECRET : undefined) } as never;

function makePrisma(overrides: {
  kyc?: Record<string, unknown> | null;
  msme?: Record<string, unknown> | null;
} = {}) {
  const msmeRow = overrides.msme === undefined ? null : overrides.msme;
  return {
    employerProfile: {
      findUnique: vi.fn(async () => PROFILE),
      update: vi.fn(async () => ({ ...PROFILE, verificationStatus: 'VERIFIED' })),
    },
    kycSubmission: {
      findFirst: vi.fn(async () =>
        overrides.kyc === undefined
          ? kycRow('VERIFIED')
          : overrides.kyc,
      ),
    },
    employerVerification: {
      findUnique: vi.fn(async () => msmeRow),
      findMany: vi.fn(async () => []),
      upsert: vi.fn(async (args: { create: Record<string, unknown> }) => ({
        id: 3n,
        publicId: 'ev_1',
        status: 'SUBMITTED',
        udyamNumber: 'UDYAM-TN-01-0012345',
        rejectionReason: null,
        submittedAt: new Date('2026-11-18T06:00:00Z'),
        decidedAt: null,
        ...args.create,
      })),
      update: vi.fn(async () => ({
        publicId: 'ev_1',
        status: 'VERIFIED',
        decidedAt: new Date('2026-11-18T06:10:00Z'),
      })),
    },
    auditLog: { create: vi.fn(async () => ({ id: 1n })) },
  };
}

describe('EmployerVerificationService.status', () => {
  it('allows hiring only when KYC and MSME are both verified', async () => {
    const prisma = makePrisma({
      kyc: kycRow('VERIFIED'),
      msme: { publicId: 'ev_1', kind: 'MSME', status: 'VERIFIED', udyamNumber: 'UDYAM-TN-01-0012345' },
    });
    const service = new EmployerVerificationService(prisma as never, config);

    const dto = await service.status(42n);

    expect(dto.canHire).toBe(true);
    expect(dto.blockedBy).toEqual([]);
    expect(dto.verificationStatus).toBe('VERIFIED');
    expect(prisma.employerProfile.update).toHaveBeenCalledWith({
      where: { id: 7n },
      data: { verificationStatus: 'VERIFIED' },
    });
  });

  it('blocks hiring and names every check that is not verified', async () => {
    const prisma = makePrisma({
      kyc: kycRow('UNDER_REVIEW'),
      msme: { publicId: 'ev_1', kind: 'MSME', status: 'REJECTED', udyamNumber: null, rejectionReason: 'Mismatch' },
    });
    const service = new EmployerVerificationService(prisma as never, config);

    const dto = await service.status(42n);

    expect(dto.canHire).toBe(false);
    expect(dto.blockedBy).toEqual(['KYC', 'MSME']);
    expect(dto.verificationStatus).toBe('UNVERIFIED');
    expect(prisma.employerProfile.update).not.toHaveBeenCalled();
  });

  it('treats a missing KYC submission as not started', async () => {
    const prisma = makePrisma({ kyc: null, msme: null });
    const service = new EmployerVerificationService(prisma as never, config);

    const dto = await service.status(42n);

    expect(dto.checks.map((c) => c.status)).toEqual(['NOT_STARTED', 'NOT_STARTED']);
    expect(dto.canHire).toBe(false);
  });
});

describe('EmployerVerificationService.submitMsme', () => {
  it('refuses a second submission while the first is with the review team', async () => {
    const prisma = makePrisma({
      msme: { publicId: 'ev_1', kind: 'MSME', status: 'UNDER_REVIEW', udyamNumber: 'UDYAM-TN-01-0012345' },
    });
    const service = new EmployerVerificationService(prisma as never, config);

    await expect(service.submitMsme(42n, { udyamNumber: 'UDYAM-TN-01-0012345' })).rejects.toBeInstanceOf(ApiError);
    expect(prisma.employerVerification.upsert).not.toHaveBeenCalled();
  });

  it('resubmits after a rejection and clears the reason', async () => {
    const prisma = makePrisma({
      msme: { publicId: 'ev_1', kind: 'MSME', status: 'REJECTED', udyamNumber: 'UDYAM-TN-01-0012345', rejectionReason: 'Mismatch' },
    });
    const service = new EmployerVerificationService(prisma as never, config);

    const check = await service.submitMsme(42n, { udyamNumber: 'UDYAM-TN-01-0012345' });

    expect(check.status).toBe('SUBMITTED');
    const upsert = prisma.employerVerification.upsert.mock.calls[0]?.[0] as { update: Record<string, unknown>; create: Record<string, unknown> };
    expect(upsert.update).toMatchObject({ status: 'SUBMITTED', rejectionReason: null });
  });
});

describe('EmployerVerificationService.adminDecide', () => {
  const pending = {
    id: 3n,
    publicId: 'ev_1',
    kind: 'MSME',
    status: 'SUBMITTED',
    udyamNumber: 'UDYAM-TN-01-0012345',
    employerProfile: { id: 7n, publicId: 'ep_1', accountId: 42n },
  };

  it('requires a reason to reject', async () => {
    const prisma = makePrisma({ msme: pending });
    prisma.employerVerification.findUnique = vi.fn(async () => pending);
    const service = new EmployerVerificationService(prisma as never, config);

    await expect(service.adminDecide(9n, 'ev_1', { decision: 'REJECT' })).rejects.toBeInstanceOf(ApiError);
    expect(prisma.employerVerification.update).not.toHaveBeenCalled();
  });

  it('approves, writes the audit row and upgrades the org badge', async () => {
    const prisma = makePrisma({
      msme: pending,
      kyc: kycRow('VERIFIED'),
    });
    prisma.employerVerification.findUnique = vi.fn(async () => pending);
    const service = new EmployerVerificationService(prisma as never, config);

    const result = await service.adminDecide(9n, 'ev_1', { decision: 'APPROVE' });

    expect(result.status).toBe('VERIFIED');
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
    expect(prisma.employerProfile.update).toHaveBeenCalledWith({
      where: { id: 7n },
      data: { verificationStatus: 'VERIFIED' },
    });
  });

  it('refuses to decide a row twice', async () => {
    const prisma = makePrisma({ msme: pending });
    prisma.employerVerification.findUnique = vi.fn(async () => ({ ...pending, status: 'VERIFIED' }));
    const service = new EmployerVerificationService(prisma as never, config);

    await expect(service.adminDecide(9n, 'ev_1', { decision: 'APPROVE' })).rejects.toBeInstanceOf(ApiError);
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });
});
