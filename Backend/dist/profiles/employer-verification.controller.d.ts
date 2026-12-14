import { type EmployerVerificationDecision, type MsmeSubmit } from '@workbridge/contracts';
import { type AuthenticatedRequest } from '../common/guards.js';
import { EmployerVerificationService } from './employer-verification.service.js';
export declare class EmployerVerificationController {
    private readonly verification;
    constructor(verification: EmployerVerificationService);
    private requestId;
    status(req: AuthenticatedRequest): Promise<{
        data: {
            employerProfilePublicId: string;
            orgName: string;
            checks: {
                kind: "MSME" | "KYC";
                status: "VERIFIED" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "NOT_STARTED";
                reference?: string | null | undefined;
                rejectionReason?: string | null | undefined;
                submittedAt?: string | null | undefined;
                decidedAt?: string | null | undefined;
                publicId?: string | null | undefined;
            }[];
            canHire: boolean;
            blockedBy: ("MSME" | "KYC")[];
            verificationStatus: string;
        };
    }>;
    submitMsme(body: MsmeSubmit, req: AuthenticatedRequest): Promise<{
        data: {
            kind: "MSME" | "KYC";
            status: "VERIFIED" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "NOT_STARTED";
            reference?: string | null | undefined;
            rejectionReason?: string | null | undefined;
            submittedAt?: string | null | undefined;
            decidedAt?: string | null | undefined;
            publicId?: string | null | undefined;
        };
    }>;
}
export declare class AdminEmployerVerificationController {
    private readonly verification;
    constructor(verification: EmployerVerificationService);
    private requestId;
    queue(): Promise<{
        data: {
            publicId: string;
            kind: "MSME" | "KYC";
            status: "VERIFIED" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "NOT_STARTED";
            orgName: string;
            city: string;
            contactName: string;
            udyamNumber?: string | null | undefined;
            submittedAt?: string | null | undefined;
        }[];
    }>;
    decide(publicId: string, body: EmployerVerificationDecision, req: AuthenticatedRequest): Promise<{
        data: {
            publicId: string;
            status: string;
            decidedAt: string | null;
        };
    }>;
}
