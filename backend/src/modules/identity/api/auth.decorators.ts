import {
  createParamDecorator,
  HttpStatus,
  SetMetadata,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiException } from '../../../common/http/api-exception.js';
import type { AuthenticatedSession } from '../application/auth.service.js';

export const PUBLIC_ROUTE = 'identity:public-route';
export const ALLOWED_WHILE_PASSWORD_CHANGE_REQUIRED =
  'identity:allowed-while-password-change-required';

export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(PUBLIC_ROUTE, true);

export const AllowedWhilePasswordChangeRequired = (): MethodDecorator &
  ClassDecorator => SetMetadata(ALLOWED_WHILE_PASSWORD_CHANGE_REQUIRED, true);

const sessions = new WeakMap<Request, AuthenticatedSession>();

export function attachAuthenticatedSession(
  request: Request,
  session: AuthenticatedSession,
): void {
  sessions.set(request, session);
}

export const CurrentSession = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedSession => {
    const session = sessions.get(context.switchToHttp().getRequest<Request>());
    if (session === undefined) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Authentication required',
      );
    }
    return session;
  },
);
