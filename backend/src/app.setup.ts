import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from './common/http/api-exception.filter.js';
import { createValidationPipe } from './common/http/validation.js';
import { requestContextMiddleware } from './common/request-context/request-context.middleware.js';
import { ENV } from './config/config.module.js';
import type { Env } from './config/env.js';

export const API_PREFIX = 'api/v1';

function parseTrustProxy(value: string): boolean | number | string {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return /^\d+$/.test(value) ? Number(value) : value;
}

export function configureApp(app: NestExpressApplication): void {
  const env = app.get<Env>(ENV);
  app.set('trust proxy', parseTrustProxy(env.TRUST_PROXY));
  app.disable('x-powered-by');
  app.use(requestContextMiddleware(env.COOKIE_SECURE));
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();
}
