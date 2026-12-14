import { type AuthenticatedRequest } from '../common/guards.js';
import { ManagerService } from './manager.service.js';
export declare class ManagerController {
    private readonly managers;
    constructor(managers: ManagerService);
    invite(req: AuthenticatedRequest, body: {
        jobPublicId: string;
        phone: string;
        name: string;
    }): Promise<{
        data: {
            manager: {
                publicId: string;
                name: string;
                phone: string;
                jobPublicId: string;
                jobTitle: string;
                linked: boolean;
            };
        };
    }>;
    mine(req: AuthenticatedRequest): Promise<{
        data: {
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
        };
    }>;
    revoke(req: AuthenticatedRequest, publicId: string): Promise<{
        data: {
            revoked: boolean;
        };
    }>;
}
