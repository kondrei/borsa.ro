import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';

async function createTestApp(envOverrides: Record<string, string>) {
  const previousEnv: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(envOverrides)) {
    previousEnv[key] = process.env[key];
    process.env[key] = value;
  }

  try {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();

    return {
      app,
      close: async () => {
        await app.close();
        for (const [key, value] of Object.entries(previousEnv)) {
          if (value === undefined) {
            delete process.env[key];
          } else {
            process.env[key] = value;
          }
        }
      },
    };
  } catch (error) {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    throw error;
  }
}

describe('Chapter 3 Media (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_media_e2e')
      .withUsername('borsa')
      .withPassword('borsa_media_e2e_pass')
      .start();

    databaseUrl = container.getConnectionUri();
    baseEnv = {
      NODE_ENV: 'test',
      PORT: '3001',
      DATABASE_URL: databaseUrl,
      DB_SSL: 'false',
      DB_POOL_MAX: '5',
      CORS_ORIGINS: 'http://localhost:3000',
      TRUST_PROXY: 'false',
      LOG_LEVEL: 'silent',
      REQUEST_TIMEOUT_MS: '15000',
      THROTTLE_DEFAULT_TTL_MS: '60000',
      THROTTLE_DEFAULT_LIMIT: '120',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '120',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '60',
      JWT_ACCESS_SECRET: 'e2e-media-access-secret-minimum-32-characters-long',
      JWT_REFRESH_SECRET: 'e2e-media-refresh-secret-minimum-32-characters-long',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
    };

    const migrationDs = new DataSource(
      buildDataSourceOptions({
        databaseUrl,
        dbSsl: false,
        dbPoolMax: 5,
        isDevelopment: false,
      }),
    );
    await migrationDs.initialize();
    await migrationDs.runMigrations();
    await migrationDs.destroy();
  }, 120000);

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('handles presigned upload creation, ownership enforcement, confirmation, and deletion', async () => {
    const testApp = await createTestApp(baseEnv);

    try {
      const server = testApp.app.getHttpServer();

      // Unauthenticated request -> 401
      await request(server)
        .post('/api/v1/media/presign')
        .send({
          filename: 'pietrosul.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 120000,
        })
        .expect(401);

      const ownerRegister = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'media-owner@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Media Owner',
        })
        .expect(201);
      const ownerToken = ownerRegister.body.tokens.accessToken as string;

      const otherRegister = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'media-other@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Other Member',
        })
        .expect(201);
      const otherToken = otherRegister.body.tokens.accessToken as string;

      // Unknown field -> 400
      await request(server)
        .post('/api/v1/media/presign')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          filename: 'pietrosul.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 120000,
          injectedField: true,
        })
        .expect(400);

      // Disallowed MIME type -> 400
      await request(server)
        .post('/api/v1/media/presign')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          filename: 'script.exe',
          mimeType: 'application/x-msdownload',
          sizeBytes: 1024,
        })
        .expect(400);

      // Valid presign -> 201
      const presignRes = await request(server)
        .post('/api/v1/media/presign')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          filename: 'pietrosul.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 120000,
          altText: 'Vârful Pietrosul Rodnei',
        })
        .expect(201);

      expect(presignRes.body.method).toBe('PUT');
      expect(presignRes.body.uploadUrl).toContain('signature=');
      expect(presignRes.body.asset.status).toBe('pending');
      const assetId = presignRes.body.asset.id as number;
      expect(typeof assetId).toBe('number');

      // Other user cannot read or confirm -> 403
      await request(server)
        .get(`/api/v1/media/${assetId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);

      await request(server)
        .post(`/api/v1/media/${assetId}/confirm`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ width: 1600, height: 900 })
        .expect(403);

      // Owner confirms upload -> 200
      const confirmRes = await request(server)
        .post(`/api/v1/media/${assetId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ width: 1600, height: 900 })
        .expect(200);

      expect(confirmRes.body.status).toBe('ready');
      expect(confirmRes.body.width).toBe(1600);
      expect(confirmRes.body.confirmedAt).toBeTruthy();

      // Re-confirming -> 409
      await request(server)
        .post(`/api/v1/media/${assetId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({})
        .expect(409);

      // Owner deletes asset -> 200, then 404
      await request(server)
        .delete(`/api/v1/media/${assetId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      await request(server)
        .get(`/api/v1/media/${assetId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(404);
    } finally {
      await testApp.close();
    }
  }, 60000);
});
