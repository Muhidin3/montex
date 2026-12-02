import { parseEnv } from './env.js';

const databaseUrl = 'postgresql://app:pw@localhost:5432/garment_dev';

describe('parseEnv', () => {
  it('applies defaults when optional variables are absent', () => {
    expect(parseEnv({ DATABASE_URL: databaseUrl })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: 5,
      TRUST_PROXY: 'loopback',
      COOKIE_SECURE: true,
      SESSION_ABSOLUTE_TIMEOUT_MINUTES: 480,
      SESSION_IDLE_TIMEOUT_MINUTES: 30,
      AUTH_MAX_FAILED_LOGINS: 5,
      AUTH_LOCKOUT_MINUTES: 15,
    });
  });

  it('parses provided values', () => {
    expect(
      parseEnv({
        NODE_ENV: 'production',
        PORT: '4000',
        DATABASE_URL: databaseUrl,
        DATABASE_POOL_MAX: '10',
        TRUST_PROXY: '1',
        COOKIE_SECURE: 'false',
        SESSION_ABSOLUTE_TIMEOUT_MINUTES: '600',
        SESSION_IDLE_TIMEOUT_MINUTES: '15',
        AUTH_MAX_FAILED_LOGINS: '3',
        AUTH_LOCKOUT_MINUTES: '30',
      }),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 4000,
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: 10,
      TRUST_PROXY: '1',
      COOKIE_SECURE: false,
      SESSION_ABSOLUTE_TIMEOUT_MINUTES: 600,
      SESSION_IDLE_TIMEOUT_MINUTES: 15,
      AUTH_MAX_FAILED_LOGINS: 3,
      AUTH_LOCKOUT_MINUTES: 30,
    });
  });

  it('accepts the postgres:// scheme', () => {
    const url = 'postgres://app:pw@localhost:5432/garment_dev';
    expect(parseEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each(['0', '65536', '3000.5', 'abc'])(
    'rejects invalid PORT %s',
    (port) => {
      expect(() => parseEnv({ DATABASE_URL: databaseUrl, PORT: port })).toThrow(
        'Invalid environment configuration: PORT',
      );
    },
  );

  it('rejects unknown NODE_ENV', () => {
    expect(() =>
      parseEnv({ DATABASE_URL: databaseUrl, NODE_ENV: 'staging' }),
    ).toThrow('Invalid environment configuration: NODE_ENV');
  });

  it('requires DATABASE_URL', () => {
    expect(() => parseEnv({})).toThrow(
      'Invalid environment configuration: DATABASE_URL',
    );
  });

  it.each(['mysql://app:pw@localhost/db', 'not-a-url'])(
    'rejects non-PostgreSQL DATABASE_URL %s',
    (url) => {
      expect(() => parseEnv({ DATABASE_URL: url })).toThrow(
        'Invalid environment configuration: DATABASE_URL',
      );
    },
  );

  it.each(['0', '51', '2.5'])('rejects invalid DATABASE_POOL_MAX %s', (max) => {
    expect(() =>
      parseEnv({ DATABASE_URL: databaseUrl, DATABASE_POOL_MAX: max }),
    ).toThrow('Invalid environment configuration: DATABASE_POOL_MAX');
  });

  it.each([
    ['COOKIE_SECURE', 'maybe'],
    ['SESSION_ABSOLUTE_TIMEOUT_MINUTES', '4'],
    ['SESSION_IDLE_TIMEOUT_MINUTES', '0'],
    ['AUTH_MAX_FAILED_LOGINS', '0'],
    ['AUTH_LOCKOUT_MINUTES', '1441'],
  ])('rejects invalid %s %s', (name, value) => {
    expect(() =>
      parseEnv({ DATABASE_URL: databaseUrl, [name]: value }),
    ).toThrow(`Invalid environment configuration: ${name}`);
  });

  it('does not include rejected values in the error message', () => {
    const secretUrl = 'mysql://app:secret-password@localhost/db';
    expect(() => parseEnv({ DATABASE_URL: secretUrl })).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('secret-password'),
      }),
    );
  });
});
