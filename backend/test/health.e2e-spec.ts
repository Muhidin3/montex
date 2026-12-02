import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from './test-app.js';

describe('Health (e2e)', () => {
  describe('with a reachable database', () => {
    let app: NestExpressApplication;

    beforeAll(async () => {
      app = await createTestApp();
    });

    afterAll(async () => {
      await app.close();
    });

    it('GET /api/v1/health returns ok without a session', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect({ status: 'ok' });
    });

    it('GET /api/v1/health/ready returns ok without a session', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/health/ready')
        .expect(200)
        .expect({ status: 'ok' });
    });

    it('does not serve routes outside the versioned prefix', async () => {
      await request(app.getHttpServer()).get('/health').expect(404);
    });

    it('returns the standard error body for unknown API routes', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/does-not-exist')
        .expect(404);
      expect(response.body).toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('with an unreachable database', () => {
    let app: NestExpressApplication;

    beforeAll(async () => {
      app = await createTestApp({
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
