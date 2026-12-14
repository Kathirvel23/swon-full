import { describe, expect, it, vi } from 'vitest';

import { JobsService } from '../jobs.service.js';

type SummaryShape = {
  seatsFilled: number;
  seatsRequired: number;
  openSeats: number;
  applicationsWaiting: number;
  earningsReadyToApprove: { paise: number; count: number };
  attendanceToday: {
    checkedIn: number;
    expected: number;
    absent: { jobPublicId: string; jobTitle: string; names: string[] }[];
  };
};

type Harness = {
  prisma: Record<string, unknown>;
  employerProfile: (id: bigint) => Promise<{ id: bigint }>;
  employerSummary: (id: bigint) => Promise<{ data: SummaryShape }>;
};

/**
 * Employer home summary (Phase 1). The dashboard numbers must cover ALL live
 * jobs and must be scoped to the caller's own employer profile — the bug this
 * replaces was a three-job fan-out that silently under-reported money and
 * attendance.
 */

type JobRow = {
  id: bigint;
  publicId: string;
  title: string;
  hiredCount: number;
  headcountRequired: number;
  applicationCount: number;
};

function service(fake: Record<string, unknown>) {
  const svc = Object.create(JobsService.prototype) as unknown as Harness;
  svc.prisma = fake;
  svc.employerProfile = async () => ({ id: 7n });
  return svc;
}

const JOBS: JobRow[] = [
  { id: 1n, publicId: 'job1', title: 'Loading', hiredCount: 4, headcountRequired: 4, applicationCount: 2 },
  { id: 2n, publicId: 'job2', title: 'Packing', hiredCount: 1, headcountRequired: 3, applicationCount: 5 },
  { id: 3n, publicId: 'job3', title: 'Cleaning', hiredCount: 2, headcountRequired: 2, applicationCount: 0 },
  { id: 4n, publicId: 'job4', title: 'Security', hiredCount: 0, headcountRequired: 2, applicationCount: 1 },
  { id: 5n, publicId: 'job5', title: 'Kitchen', hiredCount: 3, headcountRequired: 3, applicationCount: 0 },
  { id: 6n, publicId: 'job6', title: 'Billing', hiredCount: 2, headcountRequired: 6, applicationCount: 4 },
];

describe('employerSummary', () => {
  it('sums seats, open seats and applications across every live job', async () => {
    const findMany = vi.fn().mockResolvedValue(JOBS);
    const svc = service({
      job: { findMany },
      earning: { findMany: vi.fn().mockResolvedValue([]) },
      attendanceRecord: { findMany: vi.fn().mockResolvedValue([]) },
    });

    const { data } = await svc.employerSummary(99n);

    expect(data.seatsFilled).toBe(12);
    expect(data.seatsRequired).toBe(20);
    expect(data.openSeats).toBe(8);
    expect(data.applicationsWaiting).toBe(12);

    // Scoped to the caller's own employer profile — never another employer's jobs.
    const where = (findMany.mock.calls[0][0] as { where: { employerProfileId: bigint; status: { in: string[] } } }).where;
    expect(where.employerProfileId).toBe(7n);
    expect(where.status.in).toEqual(['OPEN', 'HIRING', 'FILLED', 'IN_PROGRESS']);
  });

  it('totals every eligible earning across all jobs, signed adjustments included', async () => {
    const earnFind = vi.fn().mockResolvedValue([
      { amountPaise: 50000n, adjustmentPaise: 0n },
      { amountPaise: 25000n, adjustmentPaise: -5000n },
      { amountPaise: 10000n, adjustmentPaise: 2500n },
      { amountPaise: 7000n, adjustmentPaise: 0n },
    ]);
    const svc = service({
      job: { findMany: vi.fn().mockResolvedValue(JOBS) },
      earning: { findMany: earnFind },
      attendanceRecord: { findMany: vi.fn().mockResolvedValue([]) },
    });

    const { data } = await svc.employerSummary(99n);

    expect(data.earningsReadyToApprove.count).toBe(4);
    expect(data.earningsReadyToApprove.paise).toBe(89500);

    const where = (earnFind.mock.calls[0][0] as { where: { status: string; jobId: { in: bigint[] } } }).where;
    expect(where.status).toBe('ELIGIBLE');
    expect(where.jobId.in).toHaveLength(6); // every live job, not the first three
  });

  it("groups today's absentees per job and counts check-ins", async () => {
    const svc = service({
      job: { findMany: vi.fn().mockResolvedValue(JOBS) },
      earning: { findMany: vi.fn().mockResolvedValue([]) },
      attendanceRecord: {
        findMany: vi.fn().mockResolvedValue([
          { status: 'CHECKED_IN', job: { publicId: 'job1', title: 'Loading' }, worker: { fullName: 'Anitha' } },
          { status: 'APPROVED', job: { publicId: 'job1', title: 'Loading' }, worker: { fullName: 'Bala' } },
          { status: 'NOT_STARTED', job: { publicId: 'job1', title: 'Loading' }, worker: { fullName: 'Chitra' } },
          { status: 'NO_SHOW', job: { publicId: 'job4', title: 'Security' }, worker: { fullName: 'Dinesh' } },
        ]),
      },
    });

    const { data } = await svc.employerSummary(99n);

    expect(data.attendanceToday.checkedIn).toBe(2);
    expect(data.attendanceToday.expected).toBe(4);
    expect(data.attendanceToday.absent).toEqual([
      { jobPublicId: 'job1', jobTitle: 'Loading', names: ['Chitra'] },
      { jobPublicId: 'job4', jobTitle: 'Security', names: ['Dinesh'] },
    ]);
  });

  it('returns zeros without touching earnings or attendance when there are no live jobs', async () => {
    const earnFind = vi.fn();
    const attFind = vi.fn();
    const svc = service({
      job: { findMany: vi.fn().mockResolvedValue([]) },
      earning: { findMany: earnFind },
      attendanceRecord: { findMany: attFind },
    });

    const { data } = await svc.employerSummary(99n);

    expect(data).toMatchObject({
      seatsFilled: 0,
      seatsRequired: 0,
      openSeats: 0,
      applicationsWaiting: 0,
      earningsReadyToApprove: { paise: 0, count: 0 },
      attendanceToday: { checkedIn: 0, expected: 0, absent: [] },
    });
    expect(earnFind).not.toHaveBeenCalled();
    expect(attFind).not.toHaveBeenCalled();
  });
});
