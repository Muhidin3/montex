import { Injectable } from '@nestjs/common';
import type { RequestContext } from '../../../common/request-context/request-context.js';
import { Prisma } from '../../../generated/prisma/client.js';

export type AuditData = Prisma.InputJsonObject;

export interface AuditEntry {
  action: string;
  actorId: string | null;
  context: RequestContext | null;
  sessionId?: string | null;
  entity?: { type: string; id: string };
  before?: AuditData;
  after?: AuditData;
  metadata?: AuditData;
}

function jsonOrDbNull(
  value: AuditData | undefined,
): AuditData | typeof Prisma.DbNull {
  return value ?? Prisma.DbNull;
}

export function toAuditLogData(
  entry: AuditEntry,
): Prisma.AuditLogUncheckedCreateInput {
  const { context } = entry;
  return {
    action: entry.action,
    actorId: entry.actorId,
    sessionId: entry.sessionId ?? null,
    entityType: entry.entity?.type ?? null,
    entityId: entry.entity?.id ?? null,
    beforeData: jsonOrDbNull(entry.before),
    afterData: jsonOrDbNull(entry.after),
    metadata: jsonOrDbNull(entry.metadata),
    httpMethod: context?.http?.method ?? null,
    url: context?.http?.url ?? null,
    requestId: context?.requestId ?? null,
    ipAddress: context?.ipAddress ?? null,
    userAgent: context?.userAgent ?? null,
    deviceId: context?.deviceId ?? null,
  };
}

@Injectable()
export class AuditService {
  async record(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
    await tx.auditLog.create({
      data: toAuditLogData(entry),
      select: { id: true },
    });
  }
}
