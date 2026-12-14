import { Module } from '@nestjs/common';

import { EmployerVerificationService } from './employer-verification.service.js';
import { FilesController } from './files.controller.js';
import {
  AdminEmployerVerificationController,
  EmployerVerificationController,
} from './employer-verification.controller.js';
import { ProfilesController } from './profiles.controller.js';
import { ProfilesService } from './profiles.service.js';

/** H1/H2 profiles: /me routes + authenticated file serving + hirer verification. */
@Module({
  controllers: [
    ProfilesController,
    FilesController,
    EmployerVerificationController,
    AdminEmployerVerificationController,
  ],
  providers: [ProfilesService, EmployerVerificationService],
  exports: [ProfilesService, EmployerVerificationService],
})
export class ProfilesModule {}
