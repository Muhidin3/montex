import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuditModule } from '../audit/audit.module.js';
import { AuthController } from './api/auth.controller.js';
import { AuthenticationGuard } from './api/authentication.guard.js';
import { AuthService } from './application/auth.service.js';
import { IdentityRepository } from './infra/identity.repository.js';
import { PasswordHasher } from './infra/password-hasher.js';

@Module({
  imports: [AuditModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    IdentityRepository,
    PasswordHasher,
    { provide: APP_GUARD, useClass: AuthenticationGuard },
  ],
})
export class IdentityModule {}
