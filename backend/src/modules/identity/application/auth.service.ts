import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ApiException } from '../../../common/http/api-exception.js';
import { PrismaService } from '../../../common/prisma/prisma.service.js';
import type { RequestContext } from '../../../common/request-context/request-context.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { findPasswordPolicyViolation } from '../domain/password-policy.js';
import {
  isLockedOut,
  isSessionUsable,
  shouldTouchSession,
} from '../domain/session-policy.js';
import {
  IdentityRepository,
  type LoginCandidate,
} from '../infra/identity.repository.js';
import { PasswordHasher } from '../infra/password-hasher.js';
import {
  generateSessionToken,
  hashSessionToken,
  isWellFormedSessionToken,
} from '../infra/session-token.js';

const MINUTE_MS = 60_000;

export type LoginFailureReason =
  'UNKNOWN_ACCOUNT' | 'DEACTIVATED' | 'LOCKED' | 'WRONG_PASSWORD';

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  email: string | null;
  displayName: string;
  mustChangePassword: boolean;
}

export interface LoginResult {
  token: string;
  expiresAt: Date;
  user: {
    id: string;
    email: string | null;
    displayName: string;
    mustChangePassword: boolean;
  };
}

export interface UserProfile {
  id: string;
  email: string | null;
  displayName: string;
  mustChangePassword: boolean;
  roles: { code: string; name: string }[];
  permissions: string[];
}

function invalidCredentials(): ApiException {
  return new ApiException(
    HttpStatus.UNAUTHORIZED,
    'INVALID_CREDENTIALS',
    'Email or password is incorrect',
  );
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
    private readonly repository: IdentityRepository,
    private readonly hasher: PasswordHasher,
    private readonly audit: AuditService,
  ) {}

  async login(
    email: string,
    password: string,
    context: RequestContext,
    now: Date = new Date(),
  ): Promise<LoginResult> {
    const candidate = await this.repository.findLoginCandidate(email);
    const rejection = await this.checkCandidate(candidate, password, now);
    if (rejection !== null) {
      await this.recordLoginFailure(candidate, rejection, context, now);
      throw invalidCredentials();
    }
    if (candidate === null) {
      throw invalidCredentials();
    }

    const { token, tokenHash } = generateSessionToken();
    const expiresAt = new Date(
      now.getTime() + this.env.SESSION_ABSOLUTE_TIMEOUT_MINUTES * MINUTE_MS,
    );
    await this.prisma.$transaction(async (tx) => {
      await this.repository.recordSuccessfulLogin(tx, candidate.id, now);
      const sessionId = await this.repository.createSession(tx, {
        userId: candidate.id,
        tokenHash,
        createdAt: now,
        expiresAt,
        idleTimeoutSec: this.env.SESSION_IDLE_TIMEOUT_MINUTES * 60,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });
      await this.audit.record(tx, {
        action: 'identity.session.login',
        actorId: candidate.id,
        sessionId,
        entity: { type: 'session', id: sessionId },
        context,
      });
    });

    return {
      token,
      expiresAt,
      user: {
        id: candidate.id,
        email: candidate.email,
        displayName: candidate.displayName,
        mustChangePassword: candidate.mustChangePassword,
      },
    };
  }

  async authenticate(
    token: string | undefined,
    now: Date = new Date(),
  ): Promise<AuthenticatedSession | null> {
    if (!isWellFormedSessionToken(token)) {
      return null;
    }
    const session = await this.repository.findSessionByTokenHash(
      hashSessionToken(token),
    );
    if (
      session === null ||
      session.user.isSystem ||
      session.user.deactivatedAt !== null ||
      !isSessionUsable(session, now)
    ) {
      return null;
    }
    if (shouldTouchSession(session.lastSeenAt, now)) {
      await this.repository.touchSession(session.id, now);
    }
    return {
      sessionId: session.id,
      userId: session.userId,
      email: session.user.email,
      displayName: session.user.displayName,
      mustChangePassword: session.user.mustChangePassword,
    };
  }

  async logout(
    auth: AuthenticatedSession,
    context: RequestContext,
    now: Date = new Date(),
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.repository.revokeSession(tx, auth.sessionId, {
        reason: 'LOGOUT',
        revokedById: auth.userId,
        revokedAt: now,
      });
      await this.audit.record(tx, {
        action: 'identity.session.logout',
        actorId: auth.userId,
        sessionId: auth.sessionId,
        entity: { type: 'session', id: auth.sessionId },
        context,
      });
    });
  }

  async logoutAllDevices(
    auth: AuthenticatedSession,
    context: RequestContext,
    now: Date = new Date(),
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const revokedSessions = await this.repository.revokeUserSessions(
        tx,
        auth.userId,
        {
          reason: 'LOGOUT_ALL_DEVICES',
          revokedById: auth.userId,
          revokedAt: now,
        },
      );
      await this.audit.record(tx, {
        action: 'identity.session.logout_all',
        actorId: auth.userId,
        sessionId: auth.sessionId,
        entity: { type: 'user', id: auth.userId },
        metadata: { revokedSessions },
        context,
      });
    });
  }

  async changePassword(
    auth: AuthenticatedSession,
    currentPassword: string,
    newPassword: string,
    context: RequestContext,
    now: Date = new Date(),
  ): Promise<void> {
    const storedHash = await this.repository.findPasswordHash(auth.userId);
    const currentMatches =
      storedHash !== null &&
      (await this.hasher.verify(currentPassword, storedHash));
    if (!currentMatches) {
      await this.prisma.$transaction((tx) =>
        this.audit.record(tx, {
          action: 'identity.user.password_change_failed',
          actorId: auth.userId,
          sessionId: auth.sessionId,
          entity: { type: 'user', id: auth.userId },
          metadata: { reason: 'WRONG_CURRENT_PASSWORD' },
          context,
        }),
      );
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'INVALID_CURRENT_PASSWORD',
        'Current password is incorrect',
      );
    }

    const violation = findPasswordPolicyViolation({
      newPassword,
      currentPassword,
      email: auth.email,
    });
    if (violation !== null) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'PASSWORD_POLICY_VIOLATION',
        'New password does not meet the password policy',
        { rule: violation },
      );
    }

    const newHash = await this.hasher.hash(newPassword);
    await this.prisma.$transaction(async (tx) => {
      await this.repository.updatePassword(tx, auth.userId, newHash, now);
      const revokedSessions = await this.repository.revokeUserSessions(
        tx,
        auth.userId,
        {
          reason: 'PASSWORD_CHANGED',
          revokedById: auth.userId,
          revokedAt: now,
        },
        auth.sessionId,
      );
      await this.audit.record(tx, {
        action: 'identity.user.password_change',
        actorId: auth.userId,
        sessionId: auth.sessionId,
        entity: { type: 'user', id: auth.userId },
        metadata: { revokedSessions },
        context,
      });
    });
  }

  async getProfile(auth: AuthenticatedSession): Promise<UserProfile> {
    const record = await this.repository.findUserProfile(auth.userId);
    if (record === null) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Authentication required',
      );
    }
    const permissions = new Set(
      record.roles.flatMap(({ role }) =>
        role.permissions.map(({ permission }) => permission.code),
      ),
    );
    return {
      id: record.id,
      email: record.email,
      displayName: record.displayName,
      mustChangePassword: record.mustChangePassword,
      roles: record.roles.map(({ role }) => ({
        code: role.code,
        name: role.name,
      })),
      permissions: [...permissions].sort(),
    };
  }

  private async checkCandidate(
    candidate: LoginCandidate | null,
    password: string,
    now: Date,
  ): Promise<LoginFailureReason | null> {
    if (
      candidate === null ||
      candidate.isSystem ||
      candidate.passwordHash === null
    ) {
      await this.hasher.verifyAgainstDummy(password);
      return 'UNKNOWN_ACCOUNT';
    }
    if (candidate.deactivatedAt !== null) {
      await this.hasher.verifyAgainstDummy(password);
      return 'DEACTIVATED';
    }
    if (isLockedOut(candidate.lockedUntil, now)) {
      await this.hasher.verifyAgainstDummy(password);
      return 'LOCKED';
    }
    const matches = await this.hasher.verify(password, candidate.passwordHash);
    return matches ? null : 'WRONG_PASSWORD';
  }

  private async recordLoginFailure(
    candidate: LoginCandidate | null,
    reason: LoginFailureReason,
    context: RequestContext,
    now: Date,
  ): Promise<void> {
    const actorId =
      candidate === null || candidate.isSystem ? null : candidate.id;
    await this.prisma.$transaction(async (tx) => {
      await this.audit.record(tx, {
        action: 'identity.session.login_failed',
        actorId,
        metadata: { reason },
        context,
      });
      if (reason !== 'WRONG_PASSWORD' || actorId === null) {
        return;
      }
      const lockUntil = new Date(
        now.getTime() + this.env.AUTH_LOCKOUT_MINUTES * MINUTE_MS,
      );
      const result = await this.repository.recordFailedLogin(
        tx,
        actorId,
        this.env.AUTH_MAX_FAILED_LOGINS,
        lockUntil,
      );
      if (result.lockedUntil !== null && isLockedOut(result.lockedUntil, now)) {
        await this.audit.record(tx, {
          action: 'identity.user.locked',
          actorId,
          entity: { type: 'user', id: actorId },
          metadata: { lockedUntil: result.lockedUntil.toISOString() },
          context,
        });
      }
    });
  }
}
