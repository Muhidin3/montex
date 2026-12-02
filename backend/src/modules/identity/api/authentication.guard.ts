import {
  HttpStatus,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiException } from '../../../common/http/api-exception.js';
import { readCookie } from '../../../common/http/cookies.js';
import { AuthService } from '../application/auth.service.js';
import {
  ALLOWED_WHILE_PASSWORD_CHANGE_REQUIRED,
  attachAuthenticatedSession,
  PUBLIC_ROUTE,
} from './auth.decorators.js';
import { SESSION_COOKIE } from './session-cookie.js';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, targets)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const session = await this.auth.authenticate(
      readCookie(request.headers.cookie, SESSION_COOKIE),
    );
    if (session === null) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Authentication required',
      );
    }
    const allowedDuringPasswordChange =
      this.reflector.getAllAndOverride<boolean>(
        ALLOWED_WHILE_PASSWORD_CHANGE_REQUIRED,
        targets,
      ) === true;
    if (session.mustChangePassword && !allowedDuringPasswordChange) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'PASSWORD_CHANGE_REQUIRED',
        'You must change your password before continuing',
      );
    }
    attachAuthenticatedSession(request, session);
    return true;
  }
}
