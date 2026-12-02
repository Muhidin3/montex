import { SYSTEM_USER_ID } from '../../src/modules/identity/domain/system-user.js';
import {
  Prisma,
  type PrismaClient,
} from '../../src/generated/prisma/client.js';
import {
  createTestClient,
  expectViolation,
  inRolledBackTransaction,
} from './test-database.js';

const ENTITY_ID = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const APPEND_ONLY = 'audit_logs_prevent_modification';

function auditEntry(
  overrides: Partial<Prisma.AuditLogUncheckedCreateInput> = {},
): Prisma.AuditLogUncheckedCreateInput {
  return {
    actorId: SYSTEM_USER_ID,
    action: 'identity.user.create',
    ...overrides,
  };
}

function requestEntry(
  overrides: Partial<Prisma.AuditLogUncheckedCreateInput> = {},
): Prisma.AuditLogUncheckedCreateInput {
  return auditEntry({
    sessionId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
    entityType: 'user',
    entityId: ENTITY_ID,
    beforeData: { displayName: 'Old Name' },
    afterData: { displayName: 'New Name' },
    metadata: { reason: 'typo' },
    httpMethod: 'PATCH',
    url: `/api/v1/users/${ENTITY_ID}?expand=roles`,
    requestId: 'req_01JDX4Q8Z9',
    ipAddress: '10.0.0.15',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Tab A9)',
    deviceId: 'dev_7f3a9c2e',
    ...overrides,
  });
}

describe('audit_logs schema', () => {
  let client: PrismaClient;

  beforeAll(() => {
    client = createTestClient();
  });

  afterAll(async () => {
    await client.$disconnect();
  });

  describe('inserting', () => {
    it('stores a request entry with device and request details', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: requestEntry(),
          select: {
            id: true,
            createdAt: true,
            httpMethod: true,
            url: true,
            ipAddress: true,
            deviceId: true,
            beforeData: true,
            afterData: true,
          },
        });
        expect(created).toMatchObject({
          httpMethod: 'PATCH',
          url: `/api/v1/users/${ENTITY_ID}?expand=roles`,
          ipAddress: '10.0.0.15',
          deviceId: 'dev_7f3a9c2e',
          beforeData: { displayName: 'Old Name' },
          afterData: { displayName: 'New Name' },
        });
        expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
        expect(created.createdAt).toBeInstanceOf(Date);
      });
    });

    it('stores a system entry without request details', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: auditEntry({ action: 'identity.permission.sync' }),
          select: { httpMethod: true, url: true, ipAddress: true },
        });
        expect(created).toEqual({
          httpMethod: null,
          url: null,
          ipAddress: null,
        });
      });
    });

    it('stores a failed login without an actor', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: requestEntry({
            actorId: null,
            sessionId: null,
            action: 'identity.session.login_failed',
            entityType: null,
            entityId: null,
            beforeData: Prisma.DbNull,
            afterData: Prisma.DbNull,
            httpMethod: 'POST',
            url: '/api/v1/auth/login',
          }),
          select: { actorId: true, action: true },
        });
        expect(created).toEqual({
          actorId: null,
          action: 'identity.session.login_failed',
        });
      });
    });

    it('accepts an IPv6 address', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: requestEntry({ ipAddress: '2001:db8::1' }),
          select: { ipAddress: true },
        });
        expect(created.ipAddress).toBe('2001:db8::1');
      });
    });
  });

  describe('constraints', () => {
    it.each(['identity.user', 'Identity.User.Create', 'identity user create'])(
      'rejects action %s',
      async (action) => {
        await inRolledBackTransaction(client, async (tx) => {
          await expectViolation(
            tx.auditLog.create({ data: auditEntry({ action }) }),
            'audit_logs_action_format_check',
          );
        });
      },
    );

    it('requires entity type and id together', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({ data: auditEntry({ entityType: 'user' }) }),
          'audit_logs_entity_check',
        );
      });
    });

    it('rejects an invalid entity type', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({
            data: auditEntry({ entityType: 'User', entityId: ENTITY_ID }),
          }),
          'audit_logs_entity_type_format_check',
        );
      });
    });

    it('requires HTTP method and URL together', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({ data: auditEntry({ httpMethod: 'POST' }) }),
          'audit_logs_request_check',
        );
      });
    });

    it('rejects an absolute URL', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({
            data: requestEntry({ url: 'https://evil.example/api/v1/users' }),
          }),
          'audit_logs_url_format_check',
        );
      });
    });

    it.each(['has space', '', 'x'.repeat(65)])(
      'rejects device id "%s"',
      async (deviceId) => {
        await inRolledBackTransaction(client, async (tx) => {
          await expectViolation(
            tx.auditLog.create({ data: requestEntry({ deviceId }) }),
            deviceId.length > 64
              ? 'too long for the column'
              : 'audit_logs_device_id_format_check',
          );
        });
      },
    );

    it('rejects an invalid request id', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({
            data: requestEntry({ requestId: 'req<script>' }),
          }),
          'audit_logs_request_id_format_check',
        );
      });
    });

    it('rejects an invalid IP address', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({
            data: requestEntry({ ipAddress: '999.1.1.1' }),
          }),
          'inet',
        );
      });
    });

    it.each([
      ['before_data', { beforeData: ['not', 'an', 'object'] }],
      ['after_data', { afterData: 'text' }],
      ['metadata', { metadata: 42 }],
    ] as const)('rejects non-object %s', async (column, data) => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({ data: auditEntry(data) }),
          `audit_logs_${column}_object_check`,
        );
      });
    });

    it('rejects an unknown actor', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.auditLog.create({
            data: auditEntry({
              actorId: '00000000-0000-7000-8000-0000000000ff',
            }),
          }),
          'audit_logs_actor_id_fkey',
        );
      });
    });
  });

  describe('append-only', () => {
    it('rejects updating an entry', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: requestEntry(),
          select: { id: true },
        });
        await expectViolation(
          tx.$executeRaw`UPDATE "audit_logs" SET "action" = 'identity.user.delete' WHERE "id" = ${created.id}::uuid`,
          APPEND_ONLY,
        );
      });
    });

    it('rejects updating through the Prisma client', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: requestEntry(),
          select: { id: true },
        });
        await expect(
          tx.auditLog.updateMany({
            where: { id: created.id },
            data: { ipAddress: '1.2.3.4' },
          }),
        ).rejects.toThrow();
      });
    });

    it('rejects deleting an entry', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        const created = await tx.auditLog.create({
          data: requestEntry(),
          select: { id: true },
        });
        await expectViolation(
          tx.$executeRaw`DELETE FROM "audit_logs" WHERE "id" = ${created.id}::uuid`,
          APPEND_ONLY,
        );
      });
    });

    it('rejects truncating the table', async () => {
      await inRolledBackTransaction(client, async (tx) => {
        await expectViolation(
          tx.$executeRaw`TRUNCATE TABLE "audit_logs"`,
          APPEND_ONLY,
        );
      });
    });
  });
});
