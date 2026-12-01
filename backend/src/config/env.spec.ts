import { parseEnv } from './env.js';

const databaseUrl = 'postgresql://app:pw@localhost:5432/garment_dev';

describe('parseEnv', () => {
  it('applies defaults when optional variables are absent', () => {
    expect(parseEnv({ DATABASE_URL: databaseUrl })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: 5,
    });
  });

  it('parses provided values', () => {
    expect(
      parseEnv({
        NODE_ENV: 'production',
        PORT: '4000',
        DATABASE_URL: databaseUrl,
        DATABASE_POOL_MAX: '10',
      }),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 4000,
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: 10,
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

  it('does not include rejected values in the error message', () => {
    const secretUrl = 'mysql://app:secret-password@localhost/db';
    expect(() => parseEnv({ DATABASE_URL: secretUrl })).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('secret-password'),
      }),
    );
  });
});
