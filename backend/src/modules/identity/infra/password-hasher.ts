import { Injectable } from '@nestjs/common';
import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

interface Argon2Cost {
  memory: number;
  passes: number;
  parallelism: number;
}

const DEFAULT_COST: Argon2Cost = { memory: 19_456, passes: 2, parallelism: 1 };
const COST_LIMITS = {
  memory: { min: 8_192, max: 262_144 },
  passes: { min: 1, max: 10 },
  parallelism: { min: 1, max: 8 },
} as const;
const SALT_BYTES = 16;
const HASH_BYTES = 32;
const ARGON2_VERSION = 19;
const ENCODED_PATTERN =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

interface DecodedHash {
  cost: Argon2Cost;
  salt: Buffer;
  hash: Buffer;
}

function derive(
  password: string,
  salt: Buffer,
  cost: Argon2Cost,
  length: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2(
      'argon2id',
      { message: password, nonce: salt, tagLength: length, ...cost },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

function toBase64(buffer: Buffer): string {
  return buffer.toString('base64').replace(/=+$/, '');
}

function withinLimits(cost: Argon2Cost): boolean {
  return (Object.keys(COST_LIMITS) as (keyof Argon2Cost)[]).every(
    (key) =>
      cost[key] >= COST_LIMITS[key].min && cost[key] <= COST_LIMITS[key].max,
  );
}

export function decodePasswordHash(encoded: string): DecodedHash {
  const match = ENCODED_PATTERN.exec(encoded);
  if (match === null) {
    throw new Error('Unsupported password hash format');
  }
  const [, memory, passes, parallelism, salt, hash] = match;
  const cost: Argon2Cost = {
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
  };
  if (!withinLimits(cost)) {
    throw new Error('Password hash cost is outside the allowed range');
  }
  return {
    cost,
    salt: Buffer.from(salt ?? '', 'base64'),
    hash: Buffer.from(hash ?? '', 'base64'),
  };
}

@Injectable()
export class PasswordHasher {
  private dummyHash: Promise<string> | undefined;

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const hash = await derive(password, salt, DEFAULT_COST, HASH_BYTES);
    const { memory, passes, parallelism } = DEFAULT_COST;
    return `$argon2id$v=${ARGON2_VERSION}$m=${memory},t=${passes},p=${parallelism}$${toBase64(salt)}$${toBase64(hash)}`;
  }

  async verify(password: string, encoded: string): Promise<boolean> {
    const decoded = decodePasswordHash(encoded);
    const candidate = await derive(
      password,
      decoded.salt,
      decoded.cost,
      decoded.hash.length,
    );
    return timingSafeEqual(candidate, decoded.hash);
  }

  async verifyAgainstDummy(password: string): Promise<void> {
    this.dummyHash ??= this.hash(randomBytes(SALT_BYTES).toString('hex'));
    await this.verify(password, await this.dummyHash);
  }
}
