import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service.js';
import type {
  Prisma,
  SessionRevocationReason,
} from '../../../generated/prisma/client.js';

export interface LoginCandidate {
  id: string;
  email: string | null;
  displayName: string;
  passwordHash: string | null;
  isSystem: boolean;
  mustChangePassword: boolean;
  lockedUntil: Date | null;
  deactivatedAt: Date | null;
}

export interface FailedLoginResult {
  failedLoginCount: number;
  lockedUntil: Date | null;
}

export interface NewSession {
  userId: string;
  tokenHash: Uint8Array<ArrayBuffer>;
  createdAt: Date;
  expiresAt: Date;
  idleTimeoutSec: number;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface SessionRevocation {
  reason: SessionRevocationReason;
  revokedById: string;
  revokedAt: Date;
}

const sessionWithUserSelect = {
  id: true,
  userId: true,
  expiresAt: true,
  lastSeenAt: true,
  idleTimeoutSec: true,
  revokedAt: true,
  user: {
    select: {
      email: true,
      displayName: true,
      mustChangePassword: true,
      isSystem: true,
      deactivatedAt: true,
    },
  },
} satisfies Prisma.SessionSelect;

export type SessionWithUser = Prisma.SessionGetPayload<{
  select: typeof sessionWithUserSelect;
}>;

const userProfileSelect = {
  id: true,
  email: true,
  displayName: true,
  mustChangePassword: true,
  roles: {
    where: { role: { deactivatedAt: null } },
    orderBy: { role: { code: 'asc' } },
    select: {
      role: {
        select: {
          code: true,
          name: true,
          permissions: {
            where: { permission: { retiredAt: null } },
            select: { permission: { select: { code: true } } },
          },
        },
      },
    },
  },
} satisfies Prisma.UserSelect;

export type UserProfileRecord = Prisma.UserGetPayload<{
  select: typeof userProfileSelect;
}>;

@Injectable()
export class IdentityRepository {
  constructor(private readonly prisma: PrismaService) {}

  findLoginCandidate(email: string): Promise<LoginCandidate | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        displayName: true,
        passwordHash: true,
        isSystem: true,
        mustChangePassword: true,
        lockedUntil: true,
        deactivatedAt: true,
      },
    });
  }

  async recordFailedLogin(
    tx: Prisma.TransactionClient,
    userId: string,
    maxFailedLogins: number,
    lockUntil: Date,
  ): Promise<FailedLoginResult> {
    const rows = await tx.$queryRaw<FailedLoginResult[]>`
      UPDATE "users"
      SET "failed_login_count" = CASE
            WHEN "failed_login_count" + 1 >= ${maxFailedLogins}::int THEN 0
            ELSE "failed_login_count" + 1
          END,
          "locked_until" = CASE
            WHEN "failed_login_count" + 1 >= ${maxFailedLogins}::int THEN ${lockUntil}::timestamptz
            ELSE "locked_until"
          END
      WHERE "id" = ${userId}::uuid
      RETURNING "failed_login_count" AS "failedLoginCount", "locked_until" AS "lockedUntil"`;
    const [row] = rows;
    if (row === undefined) {
      throw new Error('User disappeared while recording a failed login');
    }
    return row;
  }

  async recordSuccessfulLogin(
    tx: Prisma.TransactionClient,
    userId: string,
    at: Date,
  ): Promise<void> {
    await tx.user.update({
      where: { id: userId },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: at },
      select: { id: true },
    });
  }

  async createSession(
    tx: Prisma.TransactionClient,
    session: NewSession,
  ): Promise<string> {
    const created = await tx.session.create({
      data: { ...session, lastSeenAt: session.createdAt },
      select: { id: true },
    });
    return created.id;
  }

  findSessionByTokenHash(
    tokenHash: Uint8Array<ArrayBuffer>,
  ): Promise<SessionWithUser | null> {
    return this.prisma.session.findUnique({
      where: { tokenHash },
      select: sessionWithUserSelect,
    });
  }

  async touchSession(sessionId: string, at: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null, lastSeenAt: { lt: at } },
      data: { lastSeenAt: at },
    });
  }

  async revokeSession(
    tx: Prisma.TransactionClient,
    sessionId: string,
    revocation: SessionRevocation,
  ): Promise<number> {
    const result = await tx.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: {
        revokedAt: revocation.revokedAt,
        revokedReason: revocation.reason,
        revokedById: revocation.revokedById,
      },
    });
    return result.count;
  }

  async revokeUserSessions(
    tx: Prisma.TransactionClient,
    userId: string,
    revocation: SessionRevocation,
    exceptSessionId?: string,
  ): Promise<number> {
    const result = await tx.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: revocation.revokedAt },
        ...(exceptSessionId === undefined
          ? {}
          : { id: { not: exceptSessionId } }),
      },
      data: {
        revokedAt: revocation.revokedAt,
        revokedReason: revocation.reason,
        revokedById: revocation.revokedById,
      },
    });
    return result.count;
  }

  async findPasswordHash(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    return user?.passwordHash ?? null;
  }

  async updatePassword(
    tx: Prisma.TransactionClient,
    userId: string,
    passwordHash: string,
    changedAt: Date,
  ): Promise<void> {
    await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        passwordChangedAt: changedAt,
        mustChangePassword: false,
        updatedById: userId,
        version: { increment: 1 },
      },
      select: { id: true },
    });
  }

  findUserProfile(userId: string): Promise<UserProfileRecord | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: userProfileSelect,
    });
  }
}
