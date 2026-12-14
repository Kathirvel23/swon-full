import { BadRequestException, Body, Controller, Get, Param, Post, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { approveAttendanceSchema } from '@workbridge/contracts';

import { Roles, authOf, type AuthenticatedRequest } from '../common/guards.js';
import { ZodBody } from '../common/zod.js';
import { AttendanceService } from './attendance.service.js';
import type { AttendanceCheck, CorrectAttendance } from '@workbridge/contracts';

const MAX_PROOF_BYTES = 6 * 1024 * 1024; // one phone photo, compressed client-side

/**
 * Attendance routes (§12.3): QR token issue, check-in/out (scan or manual),
 * employer roster, day approval, corrections. Envelope convention: singles
 * as { data }. Role literals are lowercase — the RolesGuard compares them
 * case-sensitively against the JWT role.
 */
@Controller()
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post('jobs/:publicId/attendance/token')
  @Roles('employer')
  async issue(
    @Req() req: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() body: { date?: string } | undefined,
  ) {
    return { data: await this.attendance.issueToken(authOf(req).accountIdBig, publicId, body?.date) };
  }

  @Get('attendance/today')
  @Roles('worker', 'admin')
  async today(@Req() req: AuthenticatedRequest) {
    return { data: await this.attendance.today(authOf(req).accountIdBig) };
  }

  @Post('attendance/check')
  @Roles('worker', 'employer')
  async check(@Req() req: AuthenticatedRequest, @Body() body: AttendanceCheck) {
    return { data: await this.attendance.check(authOf(req).accountIdBig, body) };
  }

  @Get('jobs/:publicId/roster')
  @Roles('employer')
  async roster(@Req() req: AuthenticatedRequest, @Param('publicId') publicId: string, @Query('date') date?: string) {
    return { data: await this.attendance.roster(authOf(req).accountIdBig, publicId, date) };
  }

  @Post('attendance/approve')
  @Roles('employer')
  async approve(@Req() req: AuthenticatedRequest, @ZodBody(approveAttendanceSchema) body: { recordIds: string[] }) {
    return { data: await this.attendance.approve(authOf(req).accountIdBig, body.recordIds) };
  }

  /** Worker uploads the proof-of-work photo for their own record (multipart
   *  field "file"; lat/lng as query params). Payment cannot be released
   *  without it while ATTENDANCE_PROOF_REQUIRED is on. */
  @Post('attendance/:recordId/proof')
  @Roles('worker')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_PROOF_BYTES },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          cb(new BadRequestException('Only images are allowed'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  async uploadProof(
    @Req() req: AuthenticatedRequest,
    @Param('recordId') recordId: string,
    @UploadedFile() file: { mimetype: string; size: number; buffer: Buffer } | undefined,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
  ) {
    if (!file) throw new BadRequestException('Attach the photo as multipart field "file"');
    const latNum = lat != null && lat !== '' ? Number(lat) : undefined;
    const lngNum = lng != null && lng !== '' ? Number(lng) : undefined;
    return {
      data: await this.attendance.saveProof(
        authOf(req).accountIdBig,
        recordId,
        file,
        Number.isFinite(latNum) ? latNum : undefined,
        Number.isFinite(lngNum) ? lngNum : undefined,
      ),
    };
  }

  /** Proof photo for the worker who took it, the hiring employer, or an admin. */
  @Get('attendance/:recordId/proof')
  @Roles('worker', 'employer', 'admin')
  async getProof(@Req() req: AuthenticatedRequest, @Param('recordId') recordId: string) {
    const auth = authOf(req);
    return { data: await this.attendance.proof(auth.accountIdBig, auth.role ?? 'worker', recordId) };
  }

  @Post('attendance/:recordId/correct')
  @Roles('employer', 'admin')
  async correct(@Req() req: AuthenticatedRequest, @Param('recordId') recordId: string, @Body() body: CorrectAttendance) {
    const auth = authOf(req);
    const role = auth.role === 'admin' ? 'ADMIN' : 'EMPLOYER';
    return { data: await this.attendance.correct(auth.accountIdBig, recordId, body, role) };
  }
}
