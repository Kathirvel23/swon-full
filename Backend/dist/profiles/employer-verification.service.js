var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError } from '../common/api-error.js';
import { sha256Hex } from '../common/crypto.js';
import { decryptIdNumber, maskIdNumber } from '../kyc/kyc.domain.js';
import { PrismaService } from '../prisma/prisma.service.js';
let EmployerVerificationService = class EmployerVerificationService {
    prisma;
    config;
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
    }
    async profileOf(accountId) {
        const profile = await this.prisma.employerProfile.findUnique({
            where: { accountId },
            select: { id: true, publicId: true, orgName: true, verificationStatus: true },
        });
        if (!profile) {
            throw new ApiError('PROFILE_INCOMPLETE', 'Complete your organisation profile first');
        }
        return profile;
    }
    async kycOf(accountId) {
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
        if (!row)
            return null;
        let idNumberMasked = 'XXXXXXXXXX';
        try {
            idNumberMasked = maskIdNumber(decryptIdNumber(Buffer.from(row.idNumberEnc), this.config.get('kyc.idSecret') ?? ''));
        }
        catch {
            idNumberMasked = 'XXXXXXXXXX';
        }
        return { ...row, idNumberMasked };
    }
    async msmeOf(employerProfileId) {
        return this.prisma.employerVerification.findUnique({
            where: { employerProfileId_kind: { employerProfileId, kind: 'MSME' } },
        });
    }
    checkOf(row, kind) {
        return {
            kind,
            status: row.status,
            reference: row.reference ?? null,
            rejectionReason: row.rejectionReason ?? null,
            publicId: row.publicId,
            submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
            decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
        };
    }
    async status(accountId) {
        const profile = await this.profileOf(accountId);
        const [kyc, msme] = await Promise.all([this.kycOf(accountId), this.msmeOf(profile.id)]);
        const kycCheck = this.checkOf({
            publicId: kyc?.publicId ?? '',
            status: kyc?.status ?? 'NOT_STARTED',
            reference: kyc?.idNumberMasked ?? null,
            rejectionReason: kyc?.rejectionReason ?? null,
            submittedAt: kyc?.submittedAt ?? null,
            decidedAt: kyc?.decidedAt ?? null,
        }, 'KYC');
        const msmeCheck = this.checkOf({
            publicId: msme?.publicId ?? '',
            status: msme?.status ?? 'NOT_STARTED',
            reference: msme?.udyamNumber ?? null,
            rejectionReason: msme?.rejectionReason ?? null,
            submittedAt: msme?.submittedAt ?? null,
            decidedAt: msme?.decidedAt ?? null,
        }, 'MSME');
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
    async canHire(accountId) {
        const profile = await this.prisma.employerProfile.findUnique({
            where: { accountId },
            select: { id: true },
        });
        if (!profile)
            return false;
        const [kyc, msme] = await Promise.all([
            this.kycOf(accountId),
            this.msmeOf(profile.id),
        ]);
        return kyc?.status === 'VERIFIED' && msme?.status === 'VERIFIED';
    }
    async submitMsme(accountId, input) {
        const profile = await this.profileOf(accountId);
        const existing = await this.msmeOf(profile.id);
        if (existing && (existing.status === 'SUBMITTED' || existing.status === 'UNDER_REVIEW')) {
            throw new ApiError('STATE_INVALID', 'Your MSME verification is already with the review team');
        }
        if (existing && existing.status === 'VERIFIED' && existing.udyamNumber === input.udyamNumber) {
            return this.checkOf({
                publicId: existing.publicId,
                status: existing.status,
                reference: existing.udyamNumber,
                rejectionReason: null,
                submittedAt: existing.submittedAt,
                decidedAt: existing.decidedAt,
            }, 'MSME');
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
        return this.checkOf({
            publicId: row.publicId,
            status: row.status,
            reference: row.udyamNumber,
            rejectionReason: row.rejectionReason,
            submittedAt: row.submittedAt,
            decidedAt: row.decidedAt,
        }, 'MSME');
    }
    async adminQueue() {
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
            kind: row.kind,
            status: row.status,
            orgName: row.employerProfile.orgName,
            city: row.employerProfile.city,
            contactName: row.employerProfile.contactName,
            udyamNumber: row.udyamNumber,
            submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
        }));
    }
    async adminDecide(adminId, publicId, input, meta = {}) {
        const row = await this.prisma.employerVerification.findUnique({
            where: { publicId },
            include: { employerProfile: { select: { id: true, publicId: true, accountId: true } } },
        });
        if (!row)
            throw new ApiError('NOT_FOUND', 'Verification not found');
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
};
EmployerVerificationService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        ConfigService])
], EmployerVerificationService);
export { EmployerVerificationService };
//# sourceMappingURL=employer-verification.service.js.map