import {
  HttpStatus,
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';
import { ApiException } from './api-exception.js';

type SchemaIssues = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0];
type SchemaIssue = SchemaIssues[number];

export interface ValidationIssue {
  path: string;
  message: string;
}

function pathOf(issue: SchemaIssue): string {
  return (issue.path ?? [])
    .map((segment) =>
      typeof segment === 'object' ? String(segment.key) : String(segment),
    )
    .join('.');
}

export function toValidationException(issues: SchemaIssues): ApiException {
  const details: ValidationIssue[] = issues.map((issue) => ({
    path: pathOf(issue),
    message: issue.message,
  }));
  return new ApiException(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_FAILED',
    'Request validation failed',
    details,
  );
}

export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    transform: true,
    exceptionFactory: toValidationException,
  });
}
