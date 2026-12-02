import { Module } from '@nestjs/common';
import { PrismaModule } from './common/prisma/prisma.module.js';
import { ConfigModule } from './config/config.module.js';
import { HealthModule } from './health/health.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';

@Module({
  imports: [ConfigModule, PrismaModule, HealthModule, IdentityModule],
})
export class AppModule {}
