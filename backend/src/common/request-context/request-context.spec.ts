import { buildRequestContext, type RawRequestInfo } from './request-context.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function info(overrides: Partial<RawRequestInfo> = {}): RawRequestInfo {
  return {
    method: 'POST',
    url: '/api/v1/auth/login',
    ip: '203.0.113.9',
    userAgent: 'Mozilla/5.0 (Linux; Android 14)',
    requestIdHeader: undefined,
    deviceIdCookie: undefined,
    ...overrides,
  };
}

describe('buildRequestContext', () => {
  it('captures request and device details', () => {
    const context = buildRequestContext(
      info({ requestIdHeader: 'req-123', deviceIdCookie: 'device-abc' }),
    );
    expect(context).toEqual({
      requestId: 'req-123',
      deviceId: 'device-abc',
      ipAddress: '203.0.113.9',
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      http: { method: 'POST', url: '/api/v1/auth/login' },
    });
  });

  it('generates ids when none are supplied', () => {
    const context = buildRequestContext(info());
    expect(context.requestId).toMatch(UUID_PATTERN);
    expect(context.deviceId).toMatch(UUID_PATTERN);
  });

  it.each(['has space', 'a'.repeat(65), '<script>', ''])(
    'replaces an invalid client-supplied id %s',
    (value) => {
      const context = buildRequestContext(
        info({ requestIdHeader: value, deviceIdCookie: value }),
      );
      expect(context.requestId).toMatch(UUID_PATTERN);
      expect(context.deviceId).toMatch(UUID_PATTERN);
    },
  );

  it.each(['not-an-ip', '', undefined])('drops invalid IP %s', (ip) => {
    expect(buildRequestContext(info({ ip })).ipAddress).toBeNull();
  });

  it('keeps IPv6 addresses', () => {
    expect(
      buildRequestContext(info({ ip: '::ffff:127.0.0.1' })).ipAddress,
    ).toBe('::ffff:127.0.0.1');
  });

  it('truncates long user agents and URLs to the column limits', () => {
    const context = buildRequestContext(
      info({ userAgent: 'u'.repeat(600), url: `/${'p'.repeat(3000)}` }),
    );
    expect(context.userAgent).toHaveLength(512);
    expect(context.http?.url).toHaveLength(2048);
  });

  it('treats a blank user agent as missing', () => {
    expect(
      buildRequestContext(info({ userAgent: '   ' })).userAgent,
    ).toBeNull();
  });

  it.each(['HEAD', 'OPTIONS'])('omits request details for %s', (method) => {
    expect(buildRequestContext(info({ method })).http).toBeNull();
  });

  it('omits request details for a URL that is not a path', () => {
    expect(
      buildRequestContext(info({ url: 'http://evil.example/' })).http,
    ).toBeNull();
  });
});
