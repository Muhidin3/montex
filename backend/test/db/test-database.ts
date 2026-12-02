import { PrismaPg } from '@prisma/adapter-pg';
import { randomBytes } from 'node:crypto';
import { parseEnv } from '../../src/config/env.js';
import {
  PrismaClient,
  type Prisma,
} from '../../src/generated/prisma/client.js';

class RollbackSignal extends Error {}

export function createTestClient(): PrismaClient {
  const env = parseEnv(process.env);
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 2 }),
  });
}

export async function inRolledBackTransaction(
  client: PrismaClient,
  work: (tx: Prisma.TransactionClient) => Promise<void>,
): Promise<void> {
  try {
    await client.$transaction(async (tx) => {
      await work(tx);
      throw new RollbackSignal();
    });
  } catch (error: unknown) {
    if (error instanceof RollbackSignal) {
      return;
    }
    throw error;
  }
  throw new Error('Test transaction committed instead of rolling back');
}

export function uniqueSuffix(): string {
  return randomBytes(4).toString('hex');
}

export function tokenHash(): Uint8Array<ArrayBuffer> {
  return new Uint8Array(randomBytes(32));
}

export async function expectViolation(
  operation: Promise<unknown>,
  constraint: string,
): Promise<void> {
  const error: unknown = await operation.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error, `expected ${constraint} to be violated`).toBeInstanceOf(Error);
  const details = JSON.stringify(error, Object.getOwnPropertyNames(error));
  expect(details).toContain(constraint);
}
