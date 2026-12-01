import { SYSTEM_USER_ID } from '../../src/modules/identity/domain/system-user.js';
import type {
  Prisma,
  PrismaClient,
} from '../../src/generated/prisma/client.js';
import {
  createTestClient,
  inRolledBackTransaction,
  tokenHash,
  uniqueSuffix,
} from './test-database.js';

const PLACEHOLDER_HASH = '$argon2id$v=19$m=19456,t=2,p=1$placeholder';
const HOUR_MS = 3_600_000;

function humanUser(
  overrides: Partial<Prisma.UserUncheckedCreateInput> = {},
): Prisma.UserUncheckedCreateInput {
  return {
    email: `user.${uniqueSuffix()}@example.com`,
    displayName: 'Test User',
    passwordHash: PLACEHOLDER_HASH,
    createdById: SYSTEM_USER_ID,
    updatedById: SYSTEM_USER_ID,
    ...overrides,
  };
}

function role(
  overrides: Partial<Prisma.RoleUncheckedCreateInput> = {},
): Prisma.RoleUncheckedCreateInput {
  return {
    code: `role_${uniqueSuffix()}`,
    name: 'Test Role',
    createdById: SYSTEM_USER_ID,
    updatedById: SYSTEM_USER_ID,
    ...overrides,
  };
}

function session(
  userId: string,
  overrides: Partial<Prisma.SessionUncheckedCreateInput> = {},
): Prisma.SessionUncheckedCreateInput {
  const createdAt = new Date();
  return {
    userId,
    tokenHash: tokenHash(),
    createdAt,
    lastSeenAt: createdAt,
    expiresAt: new Date(createdAt.getTime() + 8 * HOUR_MS),
    ...overrides,
  };
}

async function expectViolation(
  operation: Promise<unknown>,
  constraint: string,
): Promise<void> {
  const error: unknown = await operation.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error, `expected ${constraint} to be violated`).toBeInstanceOf(Error);
  const details = JSON.stringify(error, Object.getOwnPropertyNames(error));
  expect(details).toContain(constraint);
}

describe('identity schema constraints', () => {
  let client: PrismaClient;

  beforeAll(() => {
    client = createTestClient();
  });

  afterAll(async () => {
    await client.$disconnect();
  });

  describe('system user', () => {
    it('exists, cannot log in, and is its own creator', async () => {
      const user = await client.user.findUniqueOrThrow({
        where: { id: SYSTEM_USER_ID },
        select: {
          email: true,
          isSystem: true,
          passwordHash: true,
          createdById: true,
          updatedById: true,
          deactivatedAt: true,
        },
      });
      expect(user).toEqual({
        email: null,
        isSystem: true,
        passwordHash: null,
        createdById: SYSTEM_USER_ID,
        updatedById: SYSTEM_USER_ID,
        deactivatedAt: null,
      });
    });

    it('cannot be deleted', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.$executeRaw`DELETE FROM "users" WHERE "id" = ${SYSTEM_USER_ID}::uuid`,
          'users_prevent_delete',
        );
      });
    });
  });

  describe('user deletion', () => {
    it('rejects deleting an unreferenced user', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        await expectViolation(
          tx.$executeRaw`DELETE FROM "users" WHERE "id" = ${user.id}::uuid`,
          'users_prevent_delete',
        );
      });
    });

    it('rejects truncating the users table', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.$executeRaw`TRUNCATE TABLE "users" CASCADE`,
          'users_prevent_delete',
        );
      });
    });
  });

  describe('users', () => {
    it('accepts a valid human user with defaults', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.user.create({
          data: humanUser({
            email: `store.manager+line-1.${uniqueSuffix()}@factory.example.et`,
          }),
          select: {
            mustChangePassword: true,
            failedLoginCount: true,
            version: true,
            isSystem: true,
          },
        });
        expect(created).toEqual({
          mustChangePassword: true,
          failedLoginCount: 0,
          version: 1,
          isSystem: false,
        });
      });
    });

    it.each([
      'Admin@example.com',
      'no-at-sign.example.com',
      'two@@example.com',
      'space in@example.com',
      'user@localhost',
      'user@example.c',
      'user@-.com.',
    ])('rejects email %s', async (email) => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ email }) }),
          'users_email_format_check',
        );
      });
    });

    it('rejects an email longer than 254 characters', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const email = `${'a'.repeat(250)}@example.com`;
        await expectViolation(
          tx.user.create({ data: humanUser({ email }) }),
          'email',
        );
      });
    });

    it('rejects a duplicate email', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const email = `dup.${uniqueSuffix()}@example.com`;
        await tx.user.create({ data: humanUser({ email }) });
        await expectViolation(
          tx.user.create({ data: humanUser({ email }) }),
          'email',
        );
      });
    });

    it('requires an email for human users', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ email: null }) }),
          'users_email_required_check',
        );
      });
    });

    it('forbids an email on system users', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({
            data: humanUser({ isSystem: true, passwordHash: null }),
          }),
          'users_email_required_check',
        );
      });
    });

    it('rejects a blank display name', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ displayName: '   ' }) }),
          'users_display_name_not_blank_check',
        );
      });
    });

    it('requires a password hash for human users', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ passwordHash: null }) }),
          'users_credential_check',
        );
      });
    });

    it('forbids a password hash on system users', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ isSystem: true, email: null }) }),
          'users_credential_check',
        );
      });
    });

    it('rejects a negative failed login count', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ failedLoginCount: -1 }) }),
          'users_failed_login_count_check',
        );
      });
    });

    it('requires deactivated_at and deactivated_by_id together', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ deactivatedAt: new Date() }) }),
          'users_deactivation_check',
        );
      });
    });

    it('accepts a complete deactivation', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.user.create({
          data: humanUser({
            deactivatedAt: new Date(),
            deactivatedById: SYSTEM_USER_ID,
          }),
          select: { deactivatedById: true },
        });
        expect(created.deactivatedById).toBe(SYSTEM_USER_ID);
      });
    });

    it('rejects a version below 1', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({ data: humanUser({ version: 0 }) }),
          'users_version_check',
        );
      });
    });

    it('rejects an unknown creator', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.user.create({
            data: humanUser({
              createdById: '00000000-0000-7000-8000-0000000000ff',
            }),
          }),
          'users_created_by_id_fkey',
        );
      });
    });
  });

  describe('roles and permissions', () => {
    it.each(['Admin', 'a', '1role', 'has-dash'])(
      'rejects role code %s',
      async (code) => {
        await inRolledBackTransaction(client, async (tx) => {
          await expectViolation(
            tx.role.create({ data: role({ code }) }),
            'roles_code_format_check',
          );
        });
      },
    );

    it('rejects a blank role name', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.role.create({ data: role({ name: ' ' }) }),
          'roles_name_not_blank_check',
        );
      });
    });

    it('requires roles to be deactivated with an actor', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.role.create({ data: role({ deactivatedById: SYSTEM_USER_ID }) }),
          'roles_deactivation_check',
        );
      });
    });

    it('accepts permission codes in module.resource.action form', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const permission = await tx.permission.create({
          data: { code: `fabric_${uniqueSuffix()}.issue.create` },
          select: { retiredAt: true },
        });
        expect(permission.retiredAt).toBeNull();
      });
    });

    it.each([
      'fabric.issue',
      'Fabric.Issue.Create',
      'fabric.issue.create.extra',
      'fabric..create',
    ])('rejects permission code %s', async (code) => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.permission.create({ data: { code } }),
          'permissions_code_format_check',
        );
      });
    });

    it('rejects granting the same permission to a role twice', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const createdRole = await tx.role.create({ data: role() });
        const permission = await tx.permission.create({
          data: { code: `cutting_${uniqueSuffix()}.report.approve` },
        });
        const grant = {
          roleId: createdRole.id,
          permissionId: permission.id,
          grantedById: SYSTEM_USER_ID,
        };
        await tx.rolePermission.create({ data: grant });
        await expectViolation(
          tx.rolePermission.create({ data: grant }),
          'role_permissions_pkey',
        );
      });
    });

    it('prevents deleting a role that is assigned to a user', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const createdRole = await tx.role.create({ data: role() });
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: createdRole.id,
            assignedById: SYSTEM_USER_ID,
          },
        });
        await expectViolation(
          tx.role.delete({ where: { id: createdRole.id } }),
          'user_roles_role_id_fkey',
        );
      });
    });

    it('rejects assigning the same role to a user twice', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const createdRole = await tx.role.create({ data: role() });
        const assignment = {
          userId: user.id,
          roleId: createdRole.id,
          assignedById: SYSTEM_USER_ID,
        };
        await tx.userRole.create({ data: assignment });
        await expectViolation(
          tx.userRole.create({ data: assignment }),
          'user_roles_pkey',
        );
      });
    });
  });

  describe('sessions', () => {
    it('accepts a valid session', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const created = await tx.session.create({
          data: session(user.id, {
            idleTimeoutSec: 1800,
            ipAddress: '192.168.1.20',
          }),
          select: { revokedAt: true, idleTimeoutSec: true },
        });
        expect(created).toEqual({ revokedAt: null, idleTimeoutSec: 1800 });
      });
    });

    it('rejects a token hash that is not 32 bytes', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        await expectViolation(
          tx.session.create({
            data: session(user.id, { tokenHash: new Uint8Array(31) }),
          }),
          'sessions_token_hash_length_check',
        );
      });
    });

    it('rejects a duplicate token hash', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const hash = tokenHash();
        await tx.session.create({
          data: session(user.id, { tokenHash: hash }),
        });
        await expectViolation(
          tx.session.create({ data: session(user.id, { tokenHash: hash }) }),
          'token_hash',
        );
      });
    });

    it('rejects an expiry that is not after creation', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const now = new Date();
        await expectViolation(
          tx.session.create({
            data: session(user.id, {
              createdAt: now,
              lastSeenAt: now,
              expiresAt: now,
            }),
          }),
          'sessions_expiry_check',
        );
      });
    });

    it('rejects last_seen_at before creation', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const now = new Date();
        await expectViolation(
          tx.session.create({
            data: session(user.id, {
              createdAt: now,
              lastSeenAt: new Date(now.getTime() - 1000),
            }),
          }),
          'sessions_last_seen_check',
        );
      });
    });

    it('rejects a non-positive idle timeout', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        await expectViolation(
          tx.session.create({ data: session(user.id, { idleTimeoutSec: 0 }) }),
          'sessions_idle_timeout_check',
        );
      });
    });

    it('requires a reason when a session is revoked', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        await expectViolation(
          tx.session.create({
            data: session(user.id, { revokedAt: new Date() }),
          }),
          'sessions_revocation_check',
        );
      });
    });

    it('rejects a revoking actor without a revocation time', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        await expectViolation(
          tx.session.create({
            data: session(user.id, { revokedById: SYSTEM_USER_ID }),
          }),
          'sessions_revoked_by_check',
        );
      });
    });

    it('accepts a fully revoked session', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const user = await tx.user.create({ data: humanUser() });
        const created = await tx.session.create({
          data: session(user.id, {
            revokedAt: new Date(),
            revokedReason: 'ADMIN_REVOKED',
            revokedById: SYSTEM_USER_ID,
          }),
          select: { revokedReason: true },
        });
        expect(created.revokedReason).toBe('ADMIN_REVOKED');
      });
    });
  });
});
