import {
  generateSessionToken,
  hashSessionToken,
  isWellFormedSessionToken,
} from './session-token.js';

describe('session tokens', () => {
  it('generates a 43-character base64url token with a 32-byte hash', () => {
    const { token, tokenHash } = generateSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(tokenHash.byteLength).toBe(32);
  });

  it('hashes deterministically so the stored hash can be looked up', () => {
    const { token, tokenHash } = generateSessionToken();
    expect(hashSessionToken(token)).toEqual(tokenHash);
  });

  it('generates different tokens each time', () => {
    expect(generateSessionToken().token).not.toBe(generateSessionToken().token);
  });

  it.each([undefined, '', 'short', 'a'.repeat(44), `${'a'.repeat(42)}=`])(
    'rejects malformed token %s',
    (token) => {
      expect(isWellFormedSessionToken(token)).toBe(false);
    },
  );

  it('accepts a generated token', () => {
    expect(isWellFormedSessionToken(generateSessionToken().token)).toBe(true);
  });
});
