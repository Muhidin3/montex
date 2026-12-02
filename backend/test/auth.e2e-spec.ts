import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { SYSTEM_USER_ID } from '../src/modules/identity/domain/system-user.js';
import { PasswordHasher } from '../src/modules/identity/infra/password-hasher.js';
import { createTestClient, uniqueSuffix } from './db/test-database.js';
import { createTestApp } from './test-app.js';

const PASSWORD = 'initial-password-1';
const NEW_PASSWORD = 'brand-new-password-2';
const MAX_FAILED_LOGINS = 3;
const hasher = new PasswordHasher();

interface TestUser {
  id: string;
  email: string;
}

interface UserOptions {
  mustChangePassword?: boolean;
  deactivated?: boolean;
}

function cookieValue(
  response: request.Response,
  name: string,
): string | undefined {
  const header = response.headers['set-cookie'];
  const cookies = Array.isArray(header) ? header : [];
  const match = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  return match?.split(';')[0]?.slice(name.length + 1);
}

function setCookieHeader(
  response: request.Response,
  name: string,
): string | undefined {
  const header = response.headers['set-cookie'];
  const cookies = Array.isArray(header) ? header : [];
  return cookies.find((cookie) => cookie.startsWith(`${name}=`));
}

describe('Auth API (e2e)', () => {
  let app: NestExpressApplication;
  let server: App;
  let db: PrismaClient;

  async function createUser(options: UserOptions = {}): Promise<TestUser> {
    const email = `user.${uniqueSuffix()}@example.com`;
    const user = await db.user.create({
      data: {
        email,
        displayName: 'Test User',
        passwordHash: await hasher.hash(PASSWORD),
        mustChangePassword: options.mustChangePassword ?? false,
        createdById: SYSTEM_USER_ID,
        updatedById: SYSTEM_USER_ID,
        ...(options.deactivated === true
          ? { deactivatedAt: new Date(), deactivatedById: SYSTEM_USER_ID }
          : {}),
      },
      select: { id: true, email: true },
    });
    return { id: user.id, email };
  }

  function login(
    agent: ReturnType<typeof request.agent>,
    email: string,
    password = PASSWORD,
  ): request.Test {
    return agent.post('/api/v1/auth/login').send({ email, password });
  }

  async function latestAudit(action: string, actorId: string | null) {
    return db.auditLog.findFirst({
      where: { action, actorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  beforeAll(async () => {
    app = await createTestApp({
      AUTH_MAX_FAILED_LOGINS: MAX_FAILED_LOGINS,
      TRUST_PROXY: 'loopback',
    });
    server = app.getHttpServer();
    db = createTestClient();
  });

  afterAll(async () => {
    await app.close();
    await db.$disconnect();
  });

  describe('POST /auth/login', () => {
    it('logs in, sets a secure session cookie, and audits the request', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      const response = await agent
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', '203.0.113.9')
        .set('X-Request-Id', 'req-login-1')
        .set('User-Agent', 'FloorTablet/1.0')
        .send({ email: `  ${user.email.toUpperCase()} `, password: PASSWORD })
        .expect(200);

      expect(response.body).toMatchObject({
        id: user.id,
        email: user.email,
        displayName: 'Test User',
        mustChangePassword: false,
      });
      expect(response.body).not.toHaveProperty('passwordHash');
      expect(response.headers['x-request-id']).toBe('req-login-1');

      const sessionCookie = setCookieHeader(response, 'sid');
      expect(sessionCookie).toMatch(/HttpOnly/);
      expect(sessionCookie).toMatch(/SameSite=Lax/);
      expect(sessionCookie).toMatch(/Path=\//);
      const deviceId = cookieValue(response, 'did');
      expect(deviceId).toBeDefined();

      const audit = await latestAudit('identity.session.login', user.id);
      expect(audit).toMatchObject({
        httpMethod: 'POST',
        url: '/api/v1/auth/login',
        requestId: 'req-login-1',
        ipAddress: '203.0.113.9',
        userAgent: 'FloorTablet/1.0',
        deviceId,
        entityType: 'session',
      });
      expect(audit?.sessionId).toBe(audit?.entityId);

      const session = await db.session.findUniqueOrThrow({
        where: { id: audit?.sessionId ?? '' },
        select: { ipAddress: true, idleTimeoutSec: true, revokedAt: true },
      });
      expect(session).toEqual({
        ipAddress: '203.0.113.9',
        idleTimeoutSec: 1800,
        revokedAt: null,
      });
    });

    it('keeps an existing device id', async () => {
      const user = await createUser();
      const response = await request(server)
        .post('/api/v1/auth/login')
        .set('Cookie', 'did=tablet-line-1')
        .send({ email: user.email, password: PASSWORD })
        .expect(200);
      expect(cookieValue(response, 'did')).toBeUndefined();
      const audit = await latestAudit('identity.session.login', user.id);
      expect(audit?.deviceId).toBe('tablet-line-1');
    });

    it('rejects an unknown email with a generic error and audits it without an actor', async () => {
      const response = await request(server)
        .post('/api/v1/auth/login')
        .set('X-Request-Id', 'req-unknown-1')
        .send({ email: 'nobody@example.com', password: PASSWORD })
        .expect(401);
      expect(response.body).toEqual({
        code: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect',
      });
      expect(setCookieHeader(response, 'sid')).toBeUndefined();
      const audit = await db.auditLog.findFirst({
        where: { requestId: 'req-unknown-1' },
      });
      expect(audit).toMatchObject({
        action: 'identity.session.login_failed',
        actorId: null,
        metadata: { reason: 'UNKNOWN_ACCOUNT' },
      });
      expect(JSON.stringify(audit)).not.toContain('nobody@example.com');
    });

    it('rejects a wrong password and counts the failure', async () => {
      const user = await createUser();
      const response = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: 'wrong-password' })
        .expect(401);
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
      const stored = await db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { failedLoginCount: true },
      });
      expect(stored.failedLoginCount).toBe(1);
      expect(
        await latestAudit('identity.session.login_failed', user.id),
      ).toMatchObject({ metadata: { reason: 'WRONG_PASSWORD' } });
    });

    it('locks the account after the maximum failures, even for the correct password', async () => {
      const user = await createUser();
      for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt += 1) {
        await request(server)
          .post('/api/v1/auth/login')
          .send({ email: user.email, password: 'wrong-password' })
          .expect(401);
      }
      const locked = await db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { lockedUntil: true, failedLoginCount: true },
      });
      expect(locked.lockedUntil?.getTime()).toBeGreaterThan(Date.now());
      expect(locked.failedLoginCount).toBe(0);
      expect(await latestAudit('identity.user.locked', user.id)).not.toBeNull();

      const response = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: PASSWORD })
        .expect(401);
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
      expect(
        await latestAudit('identity.session.login_failed', user.id),
      ).toMatchObject({ metadata: { reason: 'LOCKED' } });
    });

    it('allows login again once the lock has expired and resets the counter', async () => {
      const user = await createUser();
      await db.user.update({
        where: { id: user.id },
        data: { lockedUntil: new Date(Date.now() - 1000), failedLoginCount: 2 },
      });
      await request(server)
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: PASSWORD })
        .expect(200);
      const stored = await db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          failedLoginCount: true,
          lockedUntil: true,
          lastLoginAt: true,
        },
      });
      expect(stored.failedLoginCount).toBe(0);
      expect(stored.lockedUntil).toBeNull();
      expect(stored.lastLoginAt).not.toBeNull();
    });

    it('rejects a deactivated user with the generic error', async () => {
      const user = await createUser({ deactivated: true });
      const response = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: PASSWORD })
        .expect(401);
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
      expect(
        await latestAudit('identity.session.login_failed', user.id),
      ).toMatchObject({ metadata: { reason: 'DEACTIVATED' } });
    });

    it.each([
      [{ email: 'not-an-email', password: PASSWORD }, 'email'],
      [{ email: 'a@example.com' }, 'password'],
      [{ email: 'a@example.com', password: '' }, 'password'],
      [{ email: 'a@example.com', password: 'x'.repeat(129) }, 'password'],
      [{ email: 'a@example.com', password: PASSWORD, extra: true }, ''],
    ])('rejects invalid body %j', async (body, path) => {
      const response = await request(server)
        .post('/api/v1/auth/login')
        .send(body)
        .expect(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path })]),
      );
      expect(JSON.stringify(response.body)).not.toContain(PASSWORD);
    });

    it('rejects malformed JSON with the standard error body', async () => {
      const response = await request(server)
        .post('/api/v1/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email":')
        .expect(400);
      expect(response.body.code).toBe('BAD_REQUEST');
    });
  });

  describe('authenticated requests', () => {
    it('denies protected routes without a session', async () => {
      const response = await request(server).get('/api/v1/auth/me').expect(401);
      expect(response.body).toEqual({
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      });
    });

    it.each(['garbage', 'a'.repeat(43)])(
      'denies an invalid session cookie %s',
      async (token) => {
        await request(server)
          .get('/api/v1/auth/me')
          .set('Cookie', `sid=${token}`)
          .expect(401);
      },
    );

    it('returns the profile with active roles and permissions', async () => {
      const user = await createUser();
      const suffix = uniqueSuffix();
      const activeRole = await db.role.create({
        data: {
          code: `store_${suffix}`,
          name: 'Store',
          createdById: SYSTEM_USER_ID,
          updatedById: SYSTEM_USER_ID,
        },
      });
      const inactiveRole = await db.role.create({
        data: {
          code: `old_${suffix}`,
          name: 'Old',
          deactivatedAt: new Date(),
          deactivatedById: SYSTEM_USER_ID,
          createdById: SYSTEM_USER_ID,
          updatedById: SYSTEM_USER_ID,
        },
      });
      const [issue, receipt, retired, hidden] = await Promise.all(
        ['issue.create', 'receipt.create', 'receipt.delete', 'hidden.view'].map(
          (code) =>
            db.permission.create({
              data: {
                code: `fabric_${suffix}.${code}`,
                retiredAt: code === 'receipt.delete' ? new Date() : null,
              },
            }),
        ),
      );
      if (!issue || !receipt || !retired || !hidden) {
        throw new Error('Permission setup failed');
      }
      await db.rolePermission.createMany({
        data: [
          { roleId: activeRole.id, permissionId: issue.id },
          { roleId: activeRole.id, permissionId: receipt.id },
          { roleId: activeRole.id, permissionId: retired.id },
          { roleId: inactiveRole.id, permissionId: hidden.id },
        ].map((grant) => ({ ...grant, grantedById: SYSTEM_USER_ID })),
      });
      await db.userRole.createMany({
        data: [activeRole.id, inactiveRole.id].map((roleId) => ({
          userId: user.id,
          roleId,
          assignedById: SYSTEM_USER_ID,
        })),
      });

      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      const response = await agent.get('/api/v1/auth/me').expect(200);
      expect(response.body).toEqual({
        id: user.id,
        email: user.email,
        displayName: 'Test User',
        mustChangePassword: false,
        roles: [{ code: `store_${suffix}`, name: 'Store' }],
        permissions: [
          `fabric_${suffix}.issue.create`,
          `fabric_${suffix}.receipt.create`,
        ],
      });
    });

    it('rejects a session that has been idle too long', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      await db.session.updateMany({
        where: { userId: user.id },
        data: {
          createdAt: new Date(Date.now() - 31 * 60_000),
          lastSeenAt: new Date(Date.now() - 31 * 60_000),
        },
      });
      await agent.get('/api/v1/auth/me').expect(401);
    });

    it('rejects an expired session', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      await db.session.updateMany({
        where: { userId: user.id },
        data: {
          createdAt: new Date(Date.now() - 2 * 60_000),
          lastSeenAt: new Date(Date.now() - 60_000),
          expiresAt: new Date(Date.now() - 1000),
        },
      });
      await agent.get('/api/v1/auth/me').expect(401);
    });

    it('rejects the session of a user deactivated after login', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      await db.user.update({
        where: { id: user.id },
        data: { deactivatedAt: new Date(), deactivatedById: SYSTEM_USER_ID },
      });
      await agent.get('/api/v1/auth/me').expect(401);
    });
  });

  describe('forced password change', () => {
    it('only allows me, logout and change-password until the password is changed', async () => {
      const user = await createUser({ mustChangePassword: true });
      const agent = request.agent(server);
      const loginResponse = await login(agent, user.email).expect(200);
      expect(loginResponse.body.mustChangePassword).toBe(true);

      await agent.get('/api/v1/auth/me').expect(200);
      const blocked = await agent.post('/api/v1/auth/logout-all').expect(403);
      expect(blocked.body.code).toBe('PASSWORD_CHANGE_REQUIRED');

      await agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
        .expect(204);
      const me = await agent.get('/api/v1/auth/me').expect(200);
      expect(me.body.mustChangePassword).toBe(false);
      await agent.post('/api/v1/auth/logout-all').expect(204);
    });
  });

  describe('POST /auth/change-password', () => {
    it('changes the password, keeps this session, and revokes other sessions', async () => {
      const user = await createUser();
      const thisDevice = request.agent(server);
      const otherDevice = request.agent(server);
      await login(thisDevice, user.email).expect(200);
      await login(otherDevice, user.email).expect(200);

      await thisDevice
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
        .expect(204);

      await thisDevice.get('/api/v1/auth/me').expect(200);
      await otherDevice.get('/api/v1/auth/me').expect(401);
      await login(request.agent(server), user.email, PASSWORD).expect(401);
      await login(request.agent(server), user.email, NEW_PASSWORD).expect(200);

      const stored = await db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { version: true, passwordChangedAt: true, updatedById: true },
      });
      expect(stored.version).toBe(2);
      expect(stored.passwordChangedAt).not.toBeNull();
      expect(stored.updatedById).toBe(user.id);

      const audit = await latestAudit('identity.user.password_change', user.id);
      expect(audit).toMatchObject({ metadata: { revokedSessions: 1 } });
      expect(JSON.stringify(audit)).not.toContain(NEW_PASSWORD);
      expect(JSON.stringify(audit)).not.toContain('argon2');
    });

    it('rejects a wrong current password and audits the attempt', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      const response = await agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: 'not-my-password', newPassword: NEW_PASSWORD })
        .expect(400);
      expect(response.body.code).toBe('INVALID_CURRENT_PASSWORD');
      expect(
        await latestAudit('identity.user.password_change_failed', user.id),
      ).not.toBeNull();
    });

    it.each([
      ['short', 'TOO_SHORT'],
      [PASSWORD, 'SAME_AS_CURRENT'],
    ])('rejects new password %s with %s', async (newPassword, rule) => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      const response = await agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword })
        .expect(400);
      expect(response.body).toMatchObject({
        code: 'PASSWORD_POLICY_VIOLATION',
        details: { rule },
      });
    });

    it('rejects the email as the new password', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      const response = await agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword: user.email })
        .expect(400);
      expect(response.body.details).toEqual({ rule: 'SAME_AS_EMAIL' });
    });
  });

  describe('logout', () => {
    it('revokes the current session and clears the cookie', async () => {
      const user = await createUser();
      const agent = request.agent(server);
      await login(agent, user.email).expect(200);
      const response = await agent.post('/api/v1/auth/logout').expect(204);
      expect(setCookieHeader(response, 'sid')).toMatch(
        /Expires=Thu, 01 Jan 1970/,
      );
      await agent.get('/api/v1/auth/me').expect(401);

      const session = await db.session.findFirstOrThrow({
        where: { userId: user.id },
        select: { revokedReason: true, revokedById: true },
      });
      expect(session).toEqual({
        revokedReason: 'LOGOUT',
        revokedById: user.id,
      });
      expect(
        await latestAudit('identity.session.logout', user.id),
      ).not.toBeNull();
    });

    it('logs out every device', async () => {
      const user = await createUser();
      const first = request.agent(server);
      const second = request.agent(server);
      await login(first, user.email).expect(200);
      await login(second, user.email).expect(200);

      await first.post('/api/v1/auth/logout-all').expect(204);
      await first.get('/api/v1/auth/me').expect(401);
      await second.get('/api/v1/auth/me').expect(401);
      expect(
        await latestAudit('identity.session.logout_all', user.id),
      ).toMatchObject({ metadata: { revokedSessions: 2 } });
    });
  });
});
