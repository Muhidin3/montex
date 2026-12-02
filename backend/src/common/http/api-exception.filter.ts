import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { toApiErrorBody, type ApiErrorBody } from './api-exception.js';

const INTERNAL_ERROR: ApiErrorBody = {
  code: 'INTERNAL_ERROR',
  message: 'An unexpected error occurred',
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json(toApiErrorBody(exception));
      return;
    }
    this.logger.error(
      exception instanceof Error
        ? (exception.stack ?? exception.name)
        : 'Non-error thrown',
    );
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(INTERNAL_ERROR);
  }
}
