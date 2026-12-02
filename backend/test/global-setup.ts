import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { loadEnv } from 'vite';
import { parseEnv } from '../src/config/env.js';

const TEST_DATABASE_SUFFIX = '_test';
const RESET_SCHEMA_SQL = 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;';

export default function setup(): void {
  const env = { ...process.env, ...loadEnv('test', process.cwd(), '') };
  const { DATABASE_URL } = parseEnv(env);
  const databaseName = new URL(DATABASE_URL).pathname.slice(1);
  if (!databaseName.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `Refusing to run database tests: database name must end with "${TEST_DATABASE_SUFFIX}"`,
    );
  }
  const prismaCli = resolve('node_modules/prisma/build/index.js');
  execFileSync(process.execPath, [prismaCli, 'db', 'execute', '--stdin'], {
    env,
    input: RESET_SCHEMA_SQL,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    env,
    stdio: 'inherit',
  });
}
