import { Injectable } from '@nestjs/common';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Venue managers ("supervisors").
 *
 * A manager is a phone number invited to ONE job. They log in with the normal
 * OTP flow; the first login binds their account to the invite and gives it the
 * employer role (a manager is an employer account without an organisation),
 * so the existing roster / approve / proof routes work for them. Every one of
 * those routes re-checks `job_manager`, which is what keeps them inside their
 * own venue: they can approve attendance — and therefore release pay — only for
 * the jobs they were invited to.
 */
@Injectable()
export class ManagerService {
  constructor(private readonly prisma: PrismaService) {}

  /** Phone numbers arrive with +91, spaces or leading zero; compare on the last 10 digits. */
  static tail(phone: string): string {
    return (phone ?? '').replace(/\D/g, '').slice(-10);
  }

  async invite(accountId: bigint, jobPublicId: string, input: { phone: string; name: string }) {
    const phone = ManagerService.tail(input.phone);
    if (phone.length !== 10) throw new ApiError('VALIDATION_FAILED', 'Enter a 10-digit mobile number');
    const name = (input.name ?? '').trim();
    if (name.length < 2) throw new ApiError('VALIDATION_FAILED', 'Enter the supervisor name');

    const profile = await this.prisma.employerProfile.findUnique({ where: { accountId } });
    if (!profile) throw new ApiError('PROFILE_INCOMPLETE', 'Complete your organisation profile first');
    const job = await this.prisma.job.findUnique({
      where: { publicId: jobPublicId },
      select: { id: true, publicId: true, title: true, employerProfileId: true },
    });
    if (!job || job.employerProfileId !== profile.id) throw new ApiError('NOT_FOUND', 'Job not found');

    const row = await this.prisma.jobManager.upsert({
      where: { jobId_phone: { jobId: job.id, phone } },
      create: { jobId: job.id, phone, name, invitedByAccountId: accountId },
      update: { name, revokedAt: null, invitedByAccountId: accountId },
    });

    // Already on the platform? Attach now, so the next login is enough.
    const existing = await this.prisma.account.findFirst({
      where: { phone: { endsWith: phone } },
      select: { id: true },
    });
    if (existing) {
      await this.prisma.jobManager.update({ where: { id: row.id }, data: { accountId: existing.id } });
    }

    return {
      manager: {
        publicId: row.publicId,
        name: row.name,
        phone: row.phone,
        jobPublicId: job.publicId,
        jobTitle: job.title,
        linked: Boolean(existing),
      },
    };
  }

  /** The jobs this supervisor may open (empty for a normal employer). */
  async mine(accountId: bigint) {
    const links = await this.prisma.jobManager.findMany({
      where: { accountId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        job: {
          select: {
            publicId: true,
            title: true,
            status: true,
            workDays: { select: { workDate: true }, orderBy: { workDate: 'asc' } },
          },
        },
      },
    });
    return {
      managers: links.map((l) => ({
        publicId: l.publicId,
        name: l.name,
        job: {
          publicId: l.job.publicId,
          title: l.job.title,
          status: l.job.status,
          dates: l.job.workDays.map((w) => w.workDate.toISOString().slice(0, 10)),
        },
      })),
    };
  }

  /** Take access away. The invite row stays for the audit trail. */
  async revoke(accountId: bigint, managerPublicId: string) {
    const row = await this.prisma.jobManager.findUnique({
      where: { publicId: managerPublicId },
      include: { job: { select: { employerProfileId: true } } },
    });
    if (!row) throw new ApiError('NOT_FOUND', 'Manager not found');
    const profile = await this.prisma.employerProfile.findUnique({ where: { accountId } });
    if (!profile || profile.id !== row.job.employerProfileId) throw new ApiError('NOT_FOUND', 'Manager not found');
    if (row.revokedAt) return { revoked: true };
    await this.prisma.jobManager.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
    return { revoked: true };
  }
}
