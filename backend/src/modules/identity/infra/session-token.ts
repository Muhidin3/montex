import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export interface SessionTokenPair {
  token: string;
  tokenHash: Uint8Array<ArrayBuffer>;
}

export function hashSessionToken(token: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(createHash('sha256').update(token).digest());
}

export function generateSessionToken(): SessionTokenPair {
  const token = randomBytes(TOKEN_BYTES).toString('base64url');
  return { token, tokenHash: hashSessionToken(token) };
}

export function isWellFormedSessionToken(
  token: string | undefined,
): token is string {
  return token !== undefined && TOKEN_PATTERN.test(token);
}
