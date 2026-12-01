import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { ENV } from '../src/config/config.module.js';
import { parseEnv, type Env } from '../src/config/env.js';

async function createApp(env: Env): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(ENV)
    .useValue(env)
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({
    logger: false,
  });
  configureApp(app);
  await app.init();
  return app;
}

describe('Health (e2e)', () => {
  const env = parseEnv(process.env);

  describe('with a reachable database', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createApp(env);
    });

    afterAll(async () => {
      await app.close();
    });

    it('GET /api/v1/health returns ok', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect({ status: 'ok' });
    });

    it('GET /api/v1/health/ready returns ok', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/health/ready')
        .expect(200)
        .expect({ status: 'ok' });
    });

    it('does not serve routes outside the versioned prefix', async () => {
      await request(app.getHttpServer()).get('/health').expect(404);
    });
  });

  describe('with an unreachable database', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createApp({
        ...env,
        DATABASE_URL: 'postgresql://nobody:nothing@127.0.0.1:1/unreachable',
      });
    });

    afterAll(async () => {
      await app.close();
    });

    it('liveness still returns ok', async () => {
      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    });

    it('readiness returns 503 without leaking connection details', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health/ready')
        .expect(503);
      expect(response.body).toMatchObject({ code: 'DATABASE_UNAVAILABLE' });
      expect(JSON.stringify(response.body)).not.toContain('nothing');
      expect(JSON.stringify(response.body)).not.toContain('127.0.0.1');
    });
  });
});
