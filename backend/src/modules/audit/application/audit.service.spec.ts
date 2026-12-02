import { Prisma } from '../../../generated/prisma/client.js';
import type { RequestContext } from '../../../common/request-context/request-context.js';
import { toAuditLogData } from './audit.service.js';

const context: RequestContext = {
  requestId: 'req-1',
  deviceId: 'device-1',
  ipAddress: '10.0.0.15',
  userAgent: 'Tablet',
  http: { method: 'PATCH', url: '/api/v1/users/1' },
};

describe('toAuditLogData', () => {
  it('maps a full entry including request and device details', () => {
    expect(
      toAuditLogData({
        action: 'identity.user.update',
        actorId: 'actor-1',
        sessionId: 'session-1',
        entity: { type: 'user', id: 'user-1' },
        before: { displayName: 'Old' },
        after: { displayName: 'New' },
        metadata: { reason: 'typo' },
        context,
      }),
    ).toEqual({
      action: 'identity.user.update',
      actorId: 'actor-1',
      sessionId: 'session-1',
      entityType: 'user',
      entityId: 'user-1',
      beforeData: { displayName: 'Old' },
      afterData: { displayName: 'New' },
      metadata: { reason: 'typo' },
      httpMethod: 'PATCH',
      url: '/api/v1/users/1',
      requestId: 'req-1',
      ipAddress: '10.0.0.15',
      userAgent: 'Tablet',
      deviceId: 'device-1',
    });
  });

  it('stores missing JSON fields as database NULL, not JSON null', () => {
    const data = toAuditLogData({
      action: 'identity.permission.sync',
      actorId: 'system',
      context: null,
    });
    expect(data.beforeData).toBe(Prisma.DbNull);
    expect(data.afterData).toBe(Prisma.DbNull);
    expect(data.metadata).toBe(Prisma.DbNull);
  });

  it('leaves request fields empty for entries without a request', () => {
    expect(
      toAuditLogData({
        action: 'identity.permission.sync',
        actorId: 'system',
        context: null,
      }),
    ).toMatchObject({
      sessionId: null,
      entityType: null,
      entityId: null,
      httpMethod: null,
      url: null,
      requestId: null,
      ipAddress: null,
      userAgent: null,
      deviceId: null,
    });
  });

  it('keeps device details but no method or URL when the request method is not audited', () => {
    expect(
      toAuditLogData({
        action: 'identity.session.login',
        actorId: 'actor-1',
        context: { ...context, http: null },
      }),
    ).toMatchObject({ httpMethod: null, url: null, deviceId: 'device-1' });
  });
});
