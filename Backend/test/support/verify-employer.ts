import type { PrismaService } from '../../src/prisma/prisma.service.js';

/**
 * Make an employer allowed to publish jobs.
 *
 * Publishing needs BOTH checks VERIFIED (KYC + MSME). Older fixtures only set
 * `employerProfile.verificationStatus`, which no gate reads any more, so they
 * 403 with "not verified to hire". This writes the two rows the gate actually
 * looks at — a fixture setup, not a bypass: the gate itself stays untouched.
 */
export async function verifyEmployerByPhone(prisma: PrismaService, phone: string): Promise<void> {
  const account = await prisma.account.findFirst({
    where: { phone: { endsWith: phone.slice(-10) } },
    orderBy: { id: 'desc' },
    select: { id: true },
  });
  if (!account) throw new Error(`verifyEmployer: no account for ${phone}`);
  await verifyEmployer(prisma, account.id);
}

export async function verifyEmployer(prisma: PrismaService, accountId: bigint): Promise<void> {
  const kyc = await prisma.kycSubmission.findFirst({ where: { accountId } });
  if (kyc) {
    await prisma.kycSubmission.update({
      where: { id: kyc.id },
      data: { status: 'VERIFIED', decidedAt: new Date() },
    });
  } else {
    await prisma.kycSubmission.create({
      data: {
        accountId,
        status: 'VERIFIED',
        idType: 'PAN',
        idNumberEnc: Buffer.from('e2e-fixture'),
        idNumberHash: `e2e-${accountId.toString()}`,
        submittedAt: new Date(),
        decidedAt: new Date(),
      },
    });
  }

  const profile = await prisma.employerProfile.findUnique({ where: { accountId }, select: { id: true } });
  if (!profile) throw new Error(`verifyEmployer: no employer profile for account ${accountId}`);

  await prisma.employerVerification.upsert({
    where: { employerProfileId_kind: { employerProfileId: profile.id, kind: 'MSME' } },
    create: {
      employerProfileId: profile.id,
      kind: 'MSME',
      status: 'VERIFIED',
      udyamNumber: `UDYAM-E2E-${accountId.toString()}`,
      submittedAt: new Date(),
      decidedAt: new Date(),
    },
    update: { status: 'VERIFIED', decidedAt: new Date() },
  });
}
