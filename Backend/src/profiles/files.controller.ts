import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Response } from 'express';

import { Public } from '../common/guards.js';

/**
 * GET /files/:key — serves locally stored profile photos. Public by design:
 * the key is an unguessable UUID and the URL already travels to other users
 * (employers see applicant photos). React Native's <Image> cannot send an
 * Authorization header, so guarding this route made every avatar 401.
 * Key is sanitized to a bare filename (no path traversal) AND allowlisted to
 * the profile-photo key shape only (`${randomUUID()}.${ext}` — see
 * ProfilesService.savePhoto). KYC documents (`kyc-*` keys) share UPLOAD_DIR but
 * are served only through the stricter, logged KYC route — never here.
 */
const PHOTO_KEY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$/;

@Controller('files')
export class FilesController {
  @Public()
  @Get(':key')
  async serve(@Param('key') key: string, @Res() res: Response): Promise<void> {
    if (!key || key !== basename(key) || key.includes('..') || !PHOTO_KEY_RE.test(key)) {
      throw new NotFoundException('File not found');
    }
    const dir = process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');
    let buffer: Buffer;
    try {
      buffer = await readFile(join(dir, key));
    } catch {
      throw new NotFoundException('File not found');
    }
    const ext = key.split('.').pop()?.toLowerCase() ?? '';
    res.setHeader('content-type', MIME_BY_EXT[ext] ?? 'application/octet-stream');
    res.setHeader('cache-control', 'private, max-age=3600');
    res.send(buffer);
  }
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  bin: 'application/octet-stream',
};
