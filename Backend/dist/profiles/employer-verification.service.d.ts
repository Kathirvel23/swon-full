import { ConfigService } from '@nestjs/config';
import type { EmployerVerificationCheckDto, EmployerVerificationDecision, EmployerVerificationDto, EmployerVerificationQueueItem, MsmeSubmit } from '@workbridge/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
export declare class EmployerVerificationService {
    private readonly prisma;
    private readonly config;
    constructor(prisma: PrismaService, config: ConfigService);
    private profileOf;
    private kycOf;
    private msmeOf;
    private checkOf;
    status(accountId: bigint): Promise<EmployerVerificationDto>;
    canHire(accountId: bigint): Promise<boolean>;
    submitMsme(accountId: bigint, input: MsmeSubmit): Promise<EmployerVerificationCheckDto>;
    adminQueue(): Promise<EmployerVerificationQueueItem[]>;
    adminDecide(adminId: bigint, publicId: string, input: EmployerVerificationDecision, meta?: {
        ip?: string | null;
        requestId?: string | null;
    }): Promise<{
        publicId: string;
        status: string;
        decidedAt: string | null;
    }>;
}
