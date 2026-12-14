import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { Injectable } from '@nestjs/common';
import type {
  AvailabilityPut,
  OrgDto,
  MeDto,
  OnboardInput,
  OrgPatch,
  RoleChangeInput,
  RoleChangeRequestDto,
  SkillsInput,
  WorkerProfileDto,
  WorkerProfilePatch,
  WorkerWorkType,
} from '@workbridge/contracts';

import { ApiError } from '../common/api-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { computeEmployerCompletePct, computeWorkerCompletePct } from './completeness.js';

/**
 * /me (§14 rows 2–4): self-scoped profile reads/writes + §11.1 onboarding.
 * UI hiding is UX only — every method re-scopes by the caller's accountId.
 */
@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async me(accountId: bigint, photoUrlBase?: string): Promise<MeDto> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: {
        workerProfile: {
          include: {
            skills: { include: { skill: true } },
            availability: { include: { area: { select: { publicId: true, name: true } } }, orderBy: { workDate: 'asc' } },
            area: { select: { publicId: true, name: true } },
          },
        },
        employerProfile: {
          include: {
            area: { select: { publicId: true, name: true } },
            verifications: { where: { kind: 'MSME' }, select: { status: true }, take: 1 },
          },
        },
        notificationPref: true,
        kycSubmissions: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true } },
      },
    });
    if (!account) throw new ApiError('NOT_FOUND', 'Account not found');

    const workerProfile: WorkerProfileDto | null = account.workerProfile
      ? {
          publicId: account.workerProfile.publicId,
          fullName: account.workerProfile.fullName,
          photoUrl: account.workerProfile.photoStorageKey
            ? `${photoUrlBase ?? ''}/files/${account.workerProfile.photoStorageKey}`
            : null,
          city: account.workerProfile.city,
          area: account.workerProfile.area,
          bio: account.workerProfile.bio,
          experienceYears: account.workerProfile.experienceYears,
          openToWork: account.workerProfile.openToWork,
          workType: (account.workerProfile.workType as WorkerWorkType | null) ?? null,
          skills: account.workerProfile.skills.map((ws) => ({
            skillId: ws.skill.publicId,
            name: ws.skill.name,
            yearsHint: ws.yearsHint,
          })),
          avgRatingMilli: account.workerProfile.avgRatingMilli,
          ratingsCount: account.workerProfile.ratingsCount,
          jobsDoneCount: account.workerProfile.jobsDoneCount,
          profileCompletePct: account.workerProfile.profileCompletePct,
          kycBadge: account.kycSubmissions[0]?.status === 'VERIFIED', // H3: latest KYC decision
          availability: account.workerProfile.availability.map((slot) => ({
            publicId: slot.publicId,
            date: slot.workDate.toISOString().slice(0, 10),
            fromTime: slot.fromTime.toISOString().slice(11, 16),
            toTime: slot.toTime.toISOString().slice(11, 16),
            areaId: slot.area?.publicId ?? null,
          })),
        }
      : null;

    const org: OrgDto | null = account.employerProfile
      ? {
          publicId: account.employerProfile.publicId,
          orgName: account.employerProfile.orgName,
          orgType: account.employerProfile.orgType as OrgDto['orgType'],
          contactName: account.employerProfile.contactName,
          city: account.employerProfile.city,
          area: account.employerProfile.area,
          addressLine: account.employerProfile.addressLine,
          verificationStatus: account.employerProfile.verificationStatus,
          avgRatingMilli: account.employerProfile.avgRatingMilli,
          ratingsCount: account.employerProfile.ratingsCount,
          jobsPostedCount: account.employerProfile.jobsPostedCount,
          completenessPct: computeEmployerCompletePct({
            ...account.employerProfile,
            kycStatus: account.kycSubmissions[0]?.status ?? null,
            msmeStatus: account.employerProfile.verifications[0]?.status ?? null,
          }),
        }
      : null;

    return {
      account: {
        publicId: account.publicId,
        role: (account.role as MeDto['account']['role']) ?? null,
        phoneMasked: mask(account.phone),
        status: account.status,
      },
      workerProfile,
      org,
      notificationPrefs: account.notificationPref
        ? {
            pushEnabled: account.notificationPref.pushEnabled,
            smsEnabled: account.notificationPref.smsEnabled,
            quietHours: account.notificationPref.quietHours,
          }
        : { pushEnabled: true, smsEnabled: true, quietHours: null },
    };
  }

  /** POST /me/onboarding — one-time role selection + minimal profile (§11.1). */
  async onboard(accountId: bigint, input: OnboardInput): Promise<{ role: string }> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: { workerProfile: true, employerProfile: true },
    });
    if (!account) throw new ApiError('NOT_FOUND', 'Account not found');
    if (account.role || account.workerProfile || account.employerProfile) {
      throw new ApiError('STATE_INVALID', 'Role already selected — one role per account');
    }

    if (input.role === 'worker') {
      const areaId = input.areaId ? await this.resolveAreaId(input.areaId) : null;
      // Adults only — a null date is fine (profiles created before the field
      // existed), but a supplied date must be a real calendar date and 18+.
      const dateOfBirth = input.dateOfBirth ? parseAdultDateOfBirth(input.dateOfBirth) : null;
      const email = input.email && input.email.length > 0 ? input.email.toLowerCase() : null;
      const workerProfile = await this.prisma.workerProfile.create({
        data: {
          accountId: account.id,
          fullName: input.fullName,
          dateOfBirth,
          email,
          city: input.city ?? null,
          areaId,
          bio: input.bio ?? null,
          workType: input.workType ?? null,
        },
      });
      // Field of work — attach up to 3 catalog skills chosen at onboarding.
      if (input.skills && input.skills.length > 0) {
        const skills = await this.prisma.skill.findMany({
          where: { publicId: { in: input.skills } },
        });
        const byPublicId = new Map(skills.map((s) => [s.publicId, s.id]));
        for (const publicId of input.skills) {
          const skillId = byPublicId.get(publicId);
          if (!skillId) throw new ApiError('NOT_FOUND', 'Skill not found');
          await this.prisma.workerSkill.create({
            data: { workerProfileId: workerProfile.id, skillId },
          });
        }
      }
    } else {
      const areaId = await this.resolveAreaId(input.areaId);
      await this.prisma.employerProfile.create({
        data: {
          accountId: account.id,
          orgName: input.orgName,
          orgType: input.orgType ?? 'INDIVIDUAL',
          contactName: input.contactName,
          city: input.city,
          areaId,
          addressLine: input.addressLine,
          panRef: input.panRef ?? null,
          gstin: input.gstin ?? null,
        },
      });
    }

    await this.prisma.account.update({
      where: { id: account.id },
      data: { role: input.role, status: 'ACTIVE' }, // minimal profile done → ACTIVE (§11.1)
    });
    await this.prisma.notificationPref.upsert({
      where: { accountId: account.id },
      create: { accountId: account.id },
      update: {},
    });
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: account.id,
        actorRole: input.role,
        action: 'ACCOUNT_ONBOARDED',
        entityType: 'ACCOUNT',
        entityPublicId: account.publicId,
      },
    });
    await this.recomputeWorkerPct(accountId); // employer pct is computed on read
    return { role: input.role };
  }

  async patchWorker(accountId: bigint, patch: WorkerProfilePatch): Promise<WorkerProfileDto> {
    const profile = await this.requireWorkerProfile(accountId);
    const areaId =
      patch.areaId !== undefined ? await this.resolveAreaId(patch.areaId) : undefined;
    await this.prisma.workerProfile.update({
      where: { id: profile.id },
      data: {
        ...(patch.fullName !== undefined ? { fullName: patch.fullName } : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
        ...(patch.city !== undefined ? { city: patch.city } : {}),
        ...(areaId !== undefined ? { areaId } : {}),
        ...(patch.experienceYears !== undefined ? { experienceYears: patch.experienceYears } : {}),
        ...(patch.openToWork !== undefined ? { openToWork: patch.openToWork } : {}),
        ...(patch.workType !== undefined ? { workType: patch.workType } : {}),
      },
    });
    await this.recomputeWorkerPct(accountId);
    return (await this.me(accountId)).workerProfile as WorkerProfileDto;
  }

  async patchOrg(accountId: bigint, patch: OrgPatch): Promise<OrgDto> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: { employerProfile: true },
    });
    if (!account?.employerProfile) {
      throw new ApiError('NOT_FOUND', 'Employer profile not found — complete onboarding first');
    }
    const areaId =
      patch.areaId !== undefined ? await this.resolveAreaId(patch.areaId) : undefined;
    await this.prisma.employerProfile.update({
      where: { id: account.employerProfile.id },
      data: {
        ...(patch.orgName !== undefined ? { orgName: patch.orgName } : {}),
        ...(patch.orgType !== undefined ? { orgType: patch.orgType } : {}),
        ...(patch.contactName !== undefined ? { contactName: patch.contactName } : {}),
        ...(patch.city !== undefined ? { city: patch.city } : {}),
        ...(areaId !== undefined ? { areaId } : {}),
        ...(patch.addressLine !== undefined ? { addressLine: patch.addressLine } : {}),
        ...(patch.panRef !== undefined ? { panRef: patch.panRef } : {}),
        ...(patch.gstin !== undefined ? { gstin: patch.gstin } : {}),
      },
    });
    return (await this.me(accountId)).org as OrgDto;
  }

  /** PUT /me/skills — replace-all set, validated against the skill catalog. */
  async putSkills(accountId: bigint, input: SkillsInput): Promise<WorkerProfileDto> {
    const profile = await this.requireWorkerProfile(accountId);
    const uniqueIds = [...new Set(input.skills.map((s) => s.skillId))];
    const skills = await this.prisma.skill.findMany({ where: { publicId: { in: uniqueIds } } });
    if (skills.length !== uniqueIds.length) {
      throw new ApiError('NOT_FOUND', 'Unknown skill in selection');
    }
    await this.prisma.$transaction([
      this.prisma.workerSkill.deleteMany({ where: { workerProfileId: profile.id } }),
      this.prisma.workerSkill.createMany({
        data: input.skills.map((s) => ({
          workerProfileId: profile.id,
          skillId: skills.find((k) => k.publicId === s.skillId)!.id,
          yearsHint: s.yearsHint ?? null,
        })),
      }),
    ]);
    await this.recomputeWorkerPct(accountId);
    return (await this.me(accountId)).workerProfile as WorkerProfileDto;
  }

  /** PUT /me/availability — replace-all set (dedupe exact duplicates, from < to). */
  async putAvailability(accountId: bigint, input: AvailabilityPut): Promise<WorkerProfileDto> {
    const profile = await this.requireWorkerProfile(accountId);

    const seen = new Set<string>();
    const rows: { workDate: Date; fromTime: Date; toTime: Date; areaId: bigint | null }[] = [];
    for (const slot of input.slots) {
      if (slot.fromTime >= slot.toTime) {
        throw new ApiError('VALIDATION_FAILED', `fromTime must be before toTime (${slot.date})`);
      }
      const key = `${slot.date}|${slot.fromTime}|${slot.toTime}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({
        workDate: new Date(`${slot.date}T00:00:00.000Z`),
        fromTime: new Date(`1970-01-01T${slot.fromTime}:00.000Z`),
        toTime: new Date(`1970-01-01T${slot.toTime}:00.000Z`),
        areaId: slot.areaId ? await this.resolveAreaId(slot.areaId) : null,
      });
    }

    await this.prisma.$transaction([
      this.prisma.availabilitySlot.deleteMany({ where: { workerProfileId: profile.id } }),
      this.prisma.availabilitySlot.createMany({
        data: rows.map((r) => ({ ...r, workerProfileId: profile.id })),
      }),
    ]);
    await this.recomputeWorkerPct(accountId);
    return (await this.me(accountId)).workerProfile as WorkerProfileDto;
  }

  async setPhoto(accountId: bigint, storageKey: string): Promise<WorkerProfileDto> {
    const profile = await this.requireWorkerProfile(accountId);
    await this.prisma.workerProfile.update({
      where: { id: profile.id },
      data: { photoStorageKey: storageKey },
    });
    await this.recomputeWorkerPct(accountId);
    return (await this.me(accountId)).workerProfile as WorkerProfileDto;
  }

  /**
   * Local photo storage (Wave 1): files land under UPLOAD_DIR (default
   * Backend/uploads) behind this one method — swapping to object storage
   * presign (owner decision #14) changes ONLY this method.
   */
  async savePhoto(
    accountId: bigint,
    file: { mimetype: string; buffer: Buffer },
  ): Promise<{ storageKey: string }> {
    const ext = EXT_BY_MIME[file.mimetype] ?? 'bin';
    const dir = process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');
    await mkdir(dir, { recursive: true });
    const storageKey = `${randomUUID()}.${ext}`;
    await writeFile(join(dir, storageKey), file.buffer);
    await this.setPhoto(accountId, storageKey);
    return { storageKey };
  }

  // --- internals ----------------------------------------------------------

  private async requireWorkerProfile(accountId: bigint) {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: { workerProfile: true },
    });
    if (!account?.workerProfile) {
      throw new ApiError('NOT_FOUND', 'Worker profile not found — complete onboarding first');
    }
    return account.workerProfile;
  }

  private async resolveAreaId(publicId: string): Promise<bigint> {
    const area = await this.prisma.area.findUnique({ where: { publicId } });
    if (!area) throw new ApiError('NOT_FOUND', 'Unknown area');
    return area.id;
  }

  /** Refresh the stored worker profileCompletePct after any mutation (§9 H1). */
  private async recomputeWorkerPct(accountId: bigint): Promise<void> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: {
        workerProfile: {
          include: {
            _count: { select: { skills: true, availability: true } },
            area: { select: { publicId: true } },
          },
        },
      },
    });
    if (!account?.workerProfile) return;
    const p = account.workerProfile;
    const pct = computeWorkerCompletePct({
      fullName: p.fullName,
      photoStorageKey: p.photoStorageKey,
      areaId: p.area?.publicId ?? null,
      bio: p.bio,
      experienceYears: p.experienceYears,
      skillsCount: p._count.skills,
      availabilityCount: p._count.availability,
    });
    await this.prisma.workerProfile.update({
      where: { id: p.id },
      data: { profileCompletePct: pct },
    });
  }

  // ------------------------------------------------ self-serve deletion
  /**
   * "Delete my account" (Play Store requirement, 2026-10-23).
   *
   * Deliberately NOT a physical row delete: earnings, attendance and payment
   * history are retained for accounting/legal reasons, and the FK graph is
   * RESTRICT. Instead the account is anonymised, its images are erased from
   * disk, every session is revoked, push tokens are dropped and the phone is
   * tombstoned (kept reserved so deletion can never be used to shed a
   * sanction). Idempotent: a second call reports success without side effects.
   */
  async deleteMyAccount(
    accountId: bigint,
  ): Promise<{ deleted: true; alreadyDeleted: boolean; removedFiles: number }> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: {
        id: true,
        publicId: true,
        phone: true,
        role: true,
        status: true,
        workerProfile: { select: { photoStorageKey: true } },
        kycSubmissions: { select: { documents: { select: { storageKey: true } } } },
      },
    });
    if (!account) throw new ApiError('NOT_FOUND', 'Account not found');
    if (account.role === 'admin') {
      throw new ApiError('FORBIDDEN', 'Admin accounts cannot be self-deleted');
    }
    if (account.status === 'CLOSED' && account.phone.startsWith('deleted+')) {
      return { deleted: true, alreadyDeleted: true, removedFiles: 0 };
    }

    const keys = [
      account.workerProfile?.photoStorageKey ?? '',
      ...account.kycSubmissions.flatMap((sub) => sub.documents.map((doc) => doc.storageKey)),
    ].filter((key) => key.length > 0);

    await this.prisma.$transaction(async (tx) => {
      await tx.session.updateMany({
        where: { accountId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.pushToken.deleteMany({ where: { accountId } });
      await tx.workerProfile.updateMany({
        where: { accountId },
        data: {
          fullName: 'Deleted user',
          photoStorageKey: null,
          city: null,
          areaId: null,
          bio: null,
          openToWork: false,
          recipientRef: null,
        },
      });
      await tx.employerProfile.updateMany({
        where: { accountId },
        data: {
          orgName: 'Deleted account',
          contactName: 'Deleted user',
          addressLine: '',
          panRef: null,
          gstin: null,
        },
      });
      await tx.account.update({
        where: { id: accountId },
        data: { status: 'CLOSED', closedAt: new Date(), phone: `deleted+${account.publicId}@swon.invalid`, lastLoginAt: null },
      });
      await tx.auditLog.create({
        data: {
          actorAccountId: accountId,
          actorRole: (account.role ?? 'worker').toUpperCase(),
          action: 'ACCOUNT_DELETED_SELF',
          entityType: 'ACCOUNT',
          entityPublicId: account.publicId,
          beforeJson: { status: account.status, role: account.role, documents: keys.length },
          afterJson: { status: 'CLOSED', anonymised: true, sessionsRevoked: true, phoneReserved: true },
        },
      });
    });

    // The images themselves are the sensitive PII — erase them from disk.
    const dir = process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');
    let removed = 0;
    for (const key of keys) {
      await unlink(join(dir, key)).then(
        () => { removed += 1; },
        () => undefined,
      );
    }
    return { deleted: true, alreadyDeleted: false, removedFiles: removed };
  }

  // ------------------------------------------------ switch role (conversion)

  /**
   * POST /me/role-change — the user gives a reason and the role flips right
   * away (owner decision: no approval queue). The reason is kept on the
   * history row for support. The old profile row is never deleted, so
   * ratings, earnings and work history survive the switch.
   */
  async requestRoleChange(accountId: bigint, input: RoleChangeInput): Promise<RoleChangeRequestDto> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: {
        id: true,
        publicId: true,
        role: true,
        workerProfile: true,
        employerProfile: true,
      },
    });
    if (!account) throw new ApiError('NOT_FOUND', 'Account not found');
    const fromRole = account.role;
    if (fromRole !== 'worker' && fromRole !== 'employer') {
      throw new ApiError('STATE_INVALID', 'Choose your role first');
    }
    if (fromRole === input.toRole) {
      throw new ApiError('STATE_INVALID', 'You already use SWON in that role');
    }
    // An employer profile needs an area; the worker profile carries it.
    if (
      input.toRole === 'employer' &&
      !account.employerProfile &&
      account.workerProfile?.areaId == null
    ) {
      throw new ApiError('STATE_INVALID', 'Add your area on your profile first, then switch');
    }
    if (input.toRole === 'worker' && !account.workerProfile && !account.employerProfile) {
      throw new ApiError('STATE_INVALID', 'Complete your profile first, then switch');
    }

    // Work kind only applies when the target is the worker role.
    const askedWorkType = input.toRole === 'worker' ? (input.workType ?? null) : null;

    return this.prisma.$transaction(async (tx) => {
      // The new role needs its profile row; the old row is kept untouched.
      if (input.toRole === 'employer' && !account.employerProfile) {
        const worker = account.workerProfile!;
        await tx.employerProfile.create({
          data: {
            accountId,
            orgName: worker.fullName,
            orgType: 'INDIVIDUAL',
            contactName: worker.fullName,
            city: worker.city ?? 'Coimbatore',
            areaId: worker.areaId!,
            addressLine: worker.city ?? 'Not provided',
          },
        });
      }
      if (input.toRole === 'worker') {
        if (!account.workerProfile) {
          const org = account.employerProfile;
          await tx.workerProfile.create({
            data: {
              accountId,
              fullName: org?.contactName ?? 'SWON user',
              city: org?.city ?? null,
              areaId: org?.areaId ?? null,
              workType: askedWorkType,
            },
          });
        } else if (askedWorkType != null) {
          // Coming back as a worker: keep the old profile, record the new pref.
          await tx.workerProfile.update({ where: { accountId }, data: { workType: askedWorkType } });
        }
      }

      await tx.account.update({ where: { id: accountId }, data: { role: input.toRole } });

      // Close any request still sitting in the old approval queue, otherwise
      // write the switch straight into history as approved.
      const open = await tx.roleChangeRequest.findFirst({
        where: { accountId, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      });
      const data = {
        fromRole,
        toRole: input.toRole,
        reason: input.reason,
        workType: askedWorkType,
        status: 'APPROVED',
        decisionNote: 'Self-serve switch',
        decidedAt: new Date(),
      };
      const row = open
        ? await tx.roleChangeRequest.update({ where: { id: open.id }, data })
        : await tx.roleChangeRequest.create({ data: { accountId, ...data } });

      await tx.auditLog.create({
        data: {
          actorAccountId: accountId,
          actorRole: fromRole.toUpperCase(),
          action: 'ROLE_CHANGE_SELF',
          entityType: 'ACCOUNT',
          entityPublicId: account.publicId,
          beforeJson: { role: fromRole } as never,
          afterJson: { role: input.toRole, reason: input.reason } as never,
        },
      });

      return roleChangeDto(row);
    });
  }

  /** GET /me/role-change — the latest request in any status, or null. */
  async latestRoleChange(accountId: bigint): Promise<{ request: RoleChangeRequestDto | null }> {
    const row = await this.prisma.roleChangeRequest.findFirst({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
    });
    return { request: row ? roleChangeDto(row) : null };
  }

  /** DELETE /me/role-change — take it back while it is still pending. */
  async withdrawRoleChange(accountId: bigint): Promise<RoleChangeRequestDto> {
    const open = await this.prisma.roleChangeRequest.findFirst({
      where: { accountId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
    if (!open) throw new ApiError('STATE_INVALID', 'There is no open request to withdraw');
    const updated = await this.prisma.roleChangeRequest.update({
      where: { id: open.id },
      data: { status: 'WITHDRAWN', decidedAt: new Date() },
    });
    return roleChangeDto(updated);
  }
}

/** One shape for the wire — the screen never sees BigInts or Date objects. */
function roleChangeDto(row: {
  publicId: string;
  fromRole: string;
  toRole: string;
  reason: string;
  workType: string | null;
  status: string;
  createdAt: Date;
  decidedAt: Date | null;
  decisionNote: string | null;
}): RoleChangeRequestDto {
  return {
    publicId: row.publicId,
    fromRole: row.fromRole as RoleChangeRequestDto['fromRole'],
    toRole: row.toRole as RoleChangeRequestDto['toRole'],
    reason: row.reason,
    status: row.status as RoleChangeRequestDto['status'],
    createdAt: row.createdAt.toISOString(),
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    decisionNote: row.decisionNote,
    workType:
      row.workType === 'DAILY' || row.workType === 'CONTRACT' ? row.workType : null,
  };
}

function mask(phone: string): string {
  if (phone.length <= 6) return '***';
  return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 7)}${phone.slice(-4)}`;
}

/** Asia/Kolkata fixed offset — no DST, so a plain offset is exact. */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
/** Minimum age to take work on the platform (India: child-labour law). */
const MIN_WORK_AGE_YEARS = 18;

/**
 * Parse an onboarding date of birth ("YYYY-MM-DD") and enforce the 18+ rule.
 *
 * Dates are compared in Asia/Kolkata: a worker whose 18th birthday is TODAY in
 * India is an adult, even if UTC is still on yesterday's date. The stored value
 * is a DATE (midnight UTC) so it never shifts a day on read.
 *
 * Throws VALIDATION_FAILED for an impossible date, a future date, or < 18.
 */
export function parseAdultDateOfBirth(value: string): Date {
  const [y, m, d] = value.split('-').map((part) => Number.parseInt(part, 10));
  const utc = new Date(Date.UTC(y, m - 1, d));
  const impossible =
    Number.isNaN(utc.getTime()) ||
    utc.getUTCFullYear() !== y ||
    utc.getUTCMonth() !== m - 1 ||
    utc.getUTCDate() !== d;
  if (impossible) {
    throw new ApiError('VALIDATION_FAILED', 'dateOfBirth is not a real date (use YYYY-MM-DD)');
  }

  const ist = new Date(Date.now() + IST_OFFSET_MS);
  const todayY = ist.getUTCFullYear();
  const todayM = ist.getUTCMonth() + 1;
  const todayD = ist.getUTCDate();

  let age = todayY - y;
  if (todayM < m || (todayM === m && todayD < d)) age -= 1; // birthday not reached yet

  if (age < MIN_WORK_AGE_YEARS) {
    throw new ApiError(
      'VALIDATION_FAILED',
      `You must be ${MIN_WORK_AGE_YEARS} or older to work on SWON`,
    );
  }
  return utc;
}

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};
