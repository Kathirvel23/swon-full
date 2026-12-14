import { PrismaService } from '../prisma/prisma.service.js';
export declare class ManagerService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    static tail(phone: string): string;
    invite(accountId: bigint, jobPublicId: string, input: {
        phone: string;
        name: string;
    }): Promise<{
        manager: {
            publicId: string;
            name: string;
            phone: string;
            jobPublicId: string;
            jobTitle: string;
            linked: boolean;
        };
    }>;
    mine(accountId: bigint): Promise<{
        managers: {
            publicId: string;
            name: string;
            job: {
                publicId: string;
                title: string;
                status: string;
                dates: string[];
            };
        }[];
    }>;
    revoke(accountId: bigint, managerPublicId: string): Promise<{
        revoked: boolean;
    }>;
}
