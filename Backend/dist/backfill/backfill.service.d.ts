import { PrismaService } from '../prisma/prisma.service.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';
export declare class BackfillService {
    private readonly prisma;
    private readonly dispatcher;
    private readonly log;
    constructor(prisma: PrismaService, dispatcher: DispatcherService);
    onNoShow(jobId: bigint, workDayId: bigint, workerProfileId: bigint): Promise<number>;
    private offer;
    private distanceKm;
}
