import { PrismaService } from '../prisma/prisma.service.js';
export declare class RunLockService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    acquire(name: string, holder: string, staleMs?: number): Promise<boolean>;
    release(name: string): Promise<void>;
}
