import {
  Controller,
  Get,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { Public } from '../modules/identity/api/auth.decorators.js';

export interface HealthResponse {
  status: 'ok';
}

@Public()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  liveness(): HealthResponse {
    return { status: 'ok' };
  }

  @Get('ready')
  async readiness(): Promise<HealthResponse> {
    try {
      await this.prisma.ping();
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn(`Database readiness check failed: ${reason}`);
      throw new ServiceUnavailableException({
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database is not reachable',
      });
    }
    return { status: 'ok' };
  }
}
