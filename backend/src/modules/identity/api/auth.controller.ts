import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { RequestContext } from '../../../common/request-context/request-context.js';
import { ReqContext } from '../../../common/request-context/request-context.middleware.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  AuthService,
  type AuthenticatedSession,
  type LoginResult,
  type UserProfile,
} from '../application/auth.service.js';
import {
  AllowedWhilePasswordChangeRequired,
  CurrentSession,
  Public,
} from './auth.decorators.js';
import {
  changePasswordRequestSchema,
  loginRequestSchema,
  type ChangePasswordRequest,
  type LoginRequest,
} from './auth.schemas.js';
import { clearSessionCookie, setSessionCookie } from './session-cookie.js';

export type LoginResponse = LoginResult['user'] & { expiresAt: string };

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly auth: AuthService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body({ schema: loginRequestSchema }) body: LoginRequest,
    @ReqContext() context: RequestContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponse> {
    const result = await this.auth.login(body.email, body.password, context);
    setSessionCookie(
      response,
      result.token,
      result.expiresAt,
      this.env.COOKIE_SECURE,
    );
    return { ...result.user, expiresAt: result.expiresAt.toISOString() };
  }

  @AllowedWhilePasswordChangeRequired()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentSession() session: AuthenticatedSession,
    @ReqContext() context: RequestContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logout(session, context);
    clearSessionCookie(response, this.env.COOKIE_SECURE);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(
    @CurrentSession() session: AuthenticatedSession,
    @ReqContext() context: RequestContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logoutAllDevices(session, context);
    clearSessionCookie(response, this.env.COOKIE_SECURE);
  }

  @AllowedWhilePasswordChangeRequired()
  @Get('me')
  me(@CurrentSession() session: AuthenticatedSession): Promise<UserProfile> {
    return this.auth.getProfile(session);
  }

  @AllowedWhilePasswordChangeRequired()
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Body({ schema: changePasswordRequestSchema }) body: ChangePasswordRequest,
    @CurrentSession() session: AuthenticatedSession,
    @ReqContext() context: RequestContext,
  ): Promise<void> {
    await this.auth.changePassword(
      session,
      body.currentPassword,
      body.newPassword,
      context,
    );
  }
}
