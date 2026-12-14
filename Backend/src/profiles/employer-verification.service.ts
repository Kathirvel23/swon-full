import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  EmployerCheckKind,
  EmployerVerificationCheckDto,
  EmployerVerificationDecision,
  EmployerVerificationDto,
  EmployerVerificationQueueItem,
  MsmeSubmit,
} from '@workbridge/contracts';

import { ApiError } from '../common/api-error.js';
import { sha256Hex } from '../common/crypto.js';
import { decryptIdNumber, maskIdNumber } from '../kyc/kyc.domain.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Hirer verification (KYC + MSME) — the "verify to hire" gate.
 *
 * Deliberately the twin of the worker KYC flow: nothing auto-verifies, an admin
 * reads the row and decides. The worker's identity pipeline (`kyc_submission`)
 * is reused as-is for the KYC check, so this service only owns the MSME check
 * and the combined verdict the app renders.
 */

type ProfileRow = {
  id: bigint;
  publicId: string;
  orgName: string;
  verificationStatus: string;
};

@Injectable()
export class EmployerVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** The token's org — 422 when onboarding has not created it yet. */
  private async profileOf(accountId: bigint): Promise<ProfileRow> {
    const profile = await this.prisma.employerProfile.findUnique({
      where: { accountId },
      select: { id: true, publicId: true, orgName: true, verificationStatus: true },
    });
    if (!profile) {
      throw new ApiError('PROFILE_INCOMPLETE', 'Complete your organisation profile first');
    }
    return profile;
  }

  private async kycOf(accountId: bigint) {
    const row = await this.prisma.kycSubmission.findFirst({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      select: {
        publicId: true,
        status: true,
        idType: true,
        idNumberEnc: true,
        rejectionReason: true,
        submittedAt: true,
        decidedAt: true,
      },
    });
    if (!row) return null;
    // `id_number_masked` is not a column — it is derived from the encrypted
    // number, exactly like the worker KYC screen. A malformed/undecryptable
    // payload must never 500 the hirer's verification centre.
    let idNumberMasked = 'XXXXXXXXXX';
    try {
      idNumberMasked = maskIdNumber(
        decryptIdNumber(Buffer.from(row.idNumberEnc), this.config.get<string>('kyc.idSecret') ?? ''),
      );
    } catch {
      idNumberMasked = 'XXXXXXXXXX';
    }
    return { ...row, idNumberMasked };
  }

  private async msmeOf(employerProfileId: bigint) {
    return this.prisma.employerVerification.findUnique({
      where: { employerProfileId_kind: { employerProfileId, kind: 'MSME' } },
    });
  }

  private checkOf(row: {
    publicId: string;
    status: string;
    reference?: string | null;
    rejectionReason?: string | null;
    submittedAt?: Date | null;
    decidedAt?: Date | null;
  }, kind: EmployerCheckKind): EmployerVerificationCheckDto {
    return {
      kind,
      status: row.status as EmployerVerificationCheckDto['status'],
      reference: row.reference ?? null,
      rejectionReason: row.rejectionReason ?? null,
      publicId: row.publicId,
      submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
      decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    };
  }

  /**
   * Combined status for the hirer's verification centre.
   *
   * The org badge is upgraded, never downgraded: a hirer verified before this
   * feature existed keeps the badge until an admin says otherwise.
   */
  async status(accountId: bigint): Promise<EmployerVerificationDto> {
    const profile = await this.profileOf(accountId);
    const [kyc, msme] = await Promise.all([this.kycOf(accountId), this.msmeOf(profile.id)]);

    const kycCheck = this.checkOf(
      {
        publicId: kyc?.publicId ?? '',
        status: kyc?.status ?? 'NOT_STARTED',
        reference: kyc?.idNumberMasked ?? null,
        rejectionReason: kyc?.rejectionReason ?? null,
        submittedAt: kyc?.submittedAt ?? null,
        decidedAt: kyc?.decidedAt ?? null,
      },
      'KYC',
    );
    const msmeCheck = this.checkOf(
      {
        publicId: msme?.publicId ?? '',
        status: msme?.status ?? 'NOT_STARTED',
        reference: msme?.udyamNumber ?? null,
        rejectionReason: msme?.rejectionReason ?? null,
        submittedAt: msme?.submittedAt ?? null,
        decidedAt: msme?.decidedAt ?? null,
      },
      'MSME',
    );

    const blockedBy = [kycCheck, msmeCheck]
      .filter((check) => check.status !== 'VERIFIED')
      .map((check) => check.kind);
    const canHire = blockedBy.length === 0;

    let verificationStatus = profile.verificationStatus;
    if (canHire && verificationStatus !== 'VERIFIED') {
      await this.prisma.employerProfile.update({
        where: { id: profile.id },
        data: { verificationStatus: 'VERIFIED' },
      });
      verificationStatus = 'VERIFIED';
    }

    return {
      employerProfilePublicId: profile.publicId,
      orgName: profile.orgName,
      checks: [kycCheck, msmeCheck],
      canHire,
      blockedBy,
      verificationStatus,
    };
  }

  /** Used by the publish gate — one query, no DTO work. */
  async canHire(accountId: bigint): Promise<boolean> {
    const profile = await this.prisma.employerProfile.findUnique({
      where: { accountId },
      select: { id: true },
    });
    if (!profile) return false;
    const [kyc, msme] = await Promise.all([
      this.kycOf(accountId),
      this.msmeOf(profile.id),
    ]);
    return kyc?.status === 'VERIFIED' && msme?.status === 'VERIFIED';
  }

  /** K0/K5 twin for the MSME check: submit, or resubmit after a rejection. */
  async submitMsme(accountId: bigint, input: MsmeSubmit): Promise<EmployerVerificationCheckDto> {
    const profile = await this.profileOf(accountId);
    const existing = await this.msmeOf(profile.id);

    if (existing && (existing.status === 'SUBMITTED' || existing.status === 'UNDER_REVIEW')) {
      throw new ApiError(
        'STATE_INVALID',
        'Your MSME verification is already with the review team',
      );
    }
    if (existing && existing.status === 'VERIFIED' && existing.udyamNumber === input.udyamNumber) {
      return this.checkOf(
        {
          publicId: existing.publicId,
          status: existing.status,
          reference: existing.udyamNumber,
          rejectionReason: null,
          submittedAt: existing.submittedAt,
          decidedAt: existing.decidedAt,
        },
        'MSME',
      );
    }

    const row = await this.prisma.employerVerification.upsert({
      where: { employerProfileId_kind: { employerProfileId: profile.id, kind: 'MSME' } },
      create: {
        employerProfileId: profile.id,
        kind: 'MSME',
        udyamNumber: input.udyamNumber,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
      update: {
        udyamNumber: input.udyamNumber,
        status: 'SUBMITTED',
        submittedAt: new Date(),
        decidedAt: null,
        decidedByAccountId: null,
        rejectionReason: null,
      },
    });

    return this.checkOf(
      {
        publicId: row.publicId,
        status: row.status,
        reference: row.udyamNumber,
        rejectionReason: row.rejectionReason,
        submittedAt: row.submittedAt,
        decidedAt: row.decidedAt,
      },
      'MSME',
    );
  }

  /** Admin queue — oldest submission first, the same rule the KYC queue uses. */
  async adminQueue(): Promise<EmployerVerificationQueueItem[]> {
    const rows = await this.prisma.employerVerification.findMany({
      where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
      orderBy: [{ submittedAt: 'asc' }, { createdAt: 'asc' }],
      take: 100,
      include: {
        employerProfile: { select: { orgName: true, city: true, contactName: true } },
      },
    });
    return rows.map((row) => ({
      publicId: row.publicId,
      kind: row.kind as EmployerCheckKind,
      status: row.status as EmployerVerificationQueueItem['status'],
      orgName: row.employerProfile.orgName,
      city: row.employerProfile.city,
      contactName: row.employerProfile.contactName,
      udyamNumber: row.udyamNumber,
      submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
    }));
  }

  /** K3/K4 twin: approve or reject, always with an audit row. */
  async adminDecide(
    adminId: bigint,
    publicId: string,
    input: EmployerVerificationDecision,
    meta: { ip?: string | null; requestId?: string | null } = {},
  ) {
    const row = await this.prisma.employerVerification.findUnique({
      where: { publicId },
      include: { employerProfile: { select: { id: true, publicId: true, accountId: true } } },
    });
    if (!row) throw new ApiError('NOT_FOUND', 'Verification not found');
    if (row.status !== 'SUBMITTED' && row.status !== 'UNDER_REVIEW') {
      throw new ApiError('STATE_INVALID', 'This verification has already been decided');
    }
    if (input.decision === 'REJECT' && !input.reason) {
      throw new ApiError('VALIDATION_FAILED', 'Give the hirer a reason for the rejection');
    }

    const status = input.decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED';
    const updated = await this.prisma.employerVerification.update({
      where: { id: row.id },
      data: {
        status,
        rejectionReason: status === 'REJECTED' ? input.reason ?? null : null,
        decidedAt: new Date(),
        decidedByAccountId: adminId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorAccountId: adminId,
        actorRole: 'admin',
        action: 'EMPLOYER_VERIFICATION_DECIDED',
        entityType: 'EMPLOYER_VERIFICATION',
        entityPublicId: row.publicId,
        beforeJson: { status: row.status },
        afterJson: { status, kind: row.kind },
        requestId: meta.requestId ?? null,
        ipHash: meta.ip ? sha256Hex(meta.ip) : null,
      },
    });

    // Approval may complete the pair — upgrade the org badge in the same pass.
    if (status === 'VERIFIED') {
      const kyc = await this.kycOf(row.employerProfile.accountId);
      if (kyc?.status === 'VERIFIED') {
        await this.prisma.employerProfile.update({
          where: { id: row.employerProfile.id },
          data: { verificationStatus: 'VERIFIED' },
        });
      }
    }

    return {
      publicId: updated.publicId,
      status: updated.status,
      decidedAt: updated.decidedAt ? updated.decidedAt.toISOString() : null,
    };
  }
}
