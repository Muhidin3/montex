import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

export const AUDITED_HTTP_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
] as const;

export type AuditedHttpMethod = (typeof AUDITED_HTTP_METHODS)[number];

export interface RequestContext {
  requestId: string;
  deviceId: string;
  ipAddress: string | null;
  userAgent: string | null;
  http: { method: AuditedHttpMethod; url: string } | null;
}

export interface RawRequestInfo {
  method: string;
  url: string;
  ip: string | undefined;
  userAgent: string | undefined;
  requestIdHeader: string | undefined;
  deviceIdCookie: string | undefined;
}

const IDENTIFIER_PATTERN = /^[A-Za-z0-9._:-]{1,64}$/;
const MAX_URL_LENGTH = 2048;
const MAX_USER_AGENT_LENGTH = 512;

export function isValidIdentifier(value: string | undefined): value is string {
  return value !== undefined && IDENTIFIER_PATTERN.test(value);
}

function toAuditedMethod(method: string): AuditedHttpMethod | null {
  const upper = method.toUpperCase();
  return AUDITED_HTTP_METHODS.find((candidate) => candidate === upper) ?? null;
}

function toHttp(method: string, url: string): RequestContext['http'] {
  const auditedMethod = toAuditedMethod(method);
  if (auditedMethod === null || !url.startsWith('/')) {
    return null;
  }
  return { method: auditedMethod, url: url.slice(0, MAX_URL_LENGTH) };
}

export function buildRequestContext(info: RawRequestInfo): RequestContext {
  const userAgent = info.userAgent?.trim();
  return {
    requestId: isValidIdentifier(info.requestIdHeader)
      ? info.requestIdHeader
      : randomUUID(),
    deviceId: isValidIdentifier(info.deviceIdCookie)
      ? info.deviceIdCookie
      : randomUUID(),
    ipAddress: info.ip !== undefined && isIP(info.ip) !== 0 ? info.ip : null,
    userAgent: userAgent ? userAgent.slice(0, MAX_USER_AGENT_LENGTH) : null,
    http: toHttp(info.method, info.url),
  };
}
