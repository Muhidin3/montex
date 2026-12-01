import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts', 'test/**/*.int-spec.ts'],
    env: loadEnv('test', process.cwd(), ''),
    globalSetup: ['test/global-setup.ts'],
    fileParallelism: false,
  },
});
