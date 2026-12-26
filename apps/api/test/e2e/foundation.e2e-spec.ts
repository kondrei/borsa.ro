import 'reflect-metadata';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PaginationQuerySchema, type PaginationQuery } from '@borsa/shared';
import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { Public } from '../../src/common/decorators/index.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { runSeed } from '../../src/core/database/seeds/seed.js';
import { SystemMetadataEntity } from '../../src/core/database/seeds/system-metadata.entity.js';

const ProbeBodySchema = z.strictObject({
  title: z.string().min(1).max(100),
});

type ProbeBody = z.infer<typeof ProbeBodySchema>;

@Public()
@Controller('test-probe')
class ValidationProbeController {
  @Post('strict-body')
  public strictBody(@Body({ schema: ProbeBodySchema }) body: ProbeBody) {
    return { received: body.title };
  }

  @Get('pagination')
  public pagination(@Query({ schema: PaginationQuerySchema }) query: PaginationQuery) {
    return query;
  }
}

async function createConfiguredTestApp(envOverrides: Record<string, string>) {
  const previousEnv: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(envOverrides)) {
    previousEnv[key] = process.env[key];
    process.env[key] = value;
  }

  try {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ValidationProbeController],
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

describe('Chapter 1 Foundation & Ops (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_e2e')
      .withUsername('borsa')
      .withPassword('borsa_e2e_pass')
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
      THROTTLE_DEFAULT_LIMIT: '60',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '30',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '10',
      JWT_ACCESS_SECRET: 'e2e-foundation-access-secret-minimum-32-chars',
      JWT_REFRESH_SECRET: 'e2e-foundation-refresh-secret-minimum-32-chars',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
    };
  });

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('exits non-zero when required env vars are missing on bootstrap', () => {
    const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
    const result = spawnSync(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
      cwd: apiRoot,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: '',
        CORS_ORIGINS: '',
      },
      encoding: 'utf8',
      timeout: 30000,
    });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('DATABASE_URL');
  });

  it('runs migration:run -> migration:revert -> migration:run and idempotent seed twice', async () => {
    const dataSource = new DataSource(
      buildDataSourceOptions({
        databaseUrl,
        dbSsl: false,
        dbPoolMax: 5,
        isDevelopment: false,
      }),
    );

    await dataSource.initialize();
    try {
      const firstRun = await dataSource.runMigrations();
      expect(firstRun.length).toBeGreaterThanOrEqual(1);

      const runner = dataSource.createQueryRunner();
      try {
        expect(await runner.hasTable('system_metadata')).toBe(true);
      } finally {
        await runner.release();
      }

      for (let i = 0; i < firstRun.length; i += 1) {
        await dataSource.undoLastMigration();
      }

      const runnerAfterRevert = dataSource.createQueryRunner();
      try {
        expect(await runnerAfterRevert.hasTable('system_metadata')).toBe(false);
      } finally {
        await runnerAfterRevert.release();
      }

      const secondRun = await dataSource.runMigrations();
      expect(secondRun.length).toBeGreaterThanOrEqual(1);

      const firstSeed = await runSeed(dataSource);
      const secondSeed = await runSeed(dataSource);
      expect(firstSeed.seededKeys).toEqual(secondSeed.seededKeys);

      const rows = await dataSource.getRepository(SystemMetadataEntity).find({
        order: { id: 'ASC' },
      });
      expect(rows).toHaveLength(firstSeed.seededKeys.length);
      expect(rows[0]?.id).toBe(1);
    } finally {
      await dataSource.destroy();
    }
  });

  it('serves GET /api/v1/health with 200, x-request-id, OWASP headers, and no X-Powered-By', async () => {
    const instance = await createConfiguredTestApp(baseEnv);
    try {
      const response = await request(instance.app.getHttpServer())
        .get('/api/v1/health')
        .set('x-request-id', 'test-corr-id-0001')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'ok',
        info: {
          database: { status: 'up' },
        },
      });
      expect(response.headers['x-request-id']).toBe('test-corr-id-0001');
      expect(response.headers['x-powered-by']).toBeUndefined();
      expect(response.headers['content-security-policy']).toContain("default-src 'none'");
      expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(response.headers['strict-transport-security']).toContain('max-age=31536000');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['referrer-policy']).toBe('no-referrer');
      expect(response.headers['permissions-policy']).toBe(
        'camera=(), microphone=(), geolocation=()',
      );
      expect(response.headers['cross-origin-opener-policy']).toBe('same-origin');
      expect(response.headers['cross-origin-resource-policy']).toBe('same-site');
    } finally {
      await instance.close();
    }
  });

  it('rejects unknown fields in strict Zod schemas with 400 RFC 9457 Problem Details', async () => {
    const instance = await createConfiguredTestApp(baseEnv);
    try {
      const queryRes = await request(instance.app.getHttpServer())
        .get('/api/v1/health?unexpected=1')
        .expect(400);

      expect(queryRes.headers['content-type']).toContain('application/problem+json');
      expect(queryRes.headers['x-request-id']).toBeTruthy();
      expect(queryRes.body).toMatchObject({
        type: 'https://api.borsa.ro/problems/bad-request',
        title: 'Bad Request',
        status: 400,
      });

      const bodyRes = await request(instance.app.getHttpServer())
        .post('/api/v1/test-probe/strict-body')
        .send({ title: 'Valid', injectedAdmin: true })
        .expect(400);

      expect(bodyRes.headers['content-type']).toContain('application/problem+json');
      expect(bodyRes.body).toMatchObject({
        type: 'https://api.borsa.ro/problems/bad-request',
        title: 'Bad Request',
        status: 400,
      });

      const validPagination = await request(instance.app.getHttpServer())
        .get('/api/v1/test-probe/pagination?page=2&limit=10')
        .expect(200);
      expect(validPagination.body).toEqual({ page: 2, limit: 10 });
    } finally {
      await instance.close();
    }
  });

  it('returns 429 Too Many Requests in RFC 9457 format on burst requests', async () => {
    const instance = await createConfiguredTestApp({
      ...baseEnv,
      THROTTLE_DEFAULT_LIMIT: '3',
      THROTTLE_DEFAULT_TTL_MS: '60000',
    });

    try {
      const server = instance.app.getHttpServer();
      await request(server).get('/api/v1/health').expect(200);
      await request(server).get('/api/v1/health').expect(200);
      await request(server).get('/api/v1/health').expect(200);

      const throttled = await request(server).get('/api/v1/health').expect(429);
      expect(throttled.headers['content-type']).toContain('application/problem+json');
      expect(throttled.headers['x-request-id']).toBeTruthy();
      expect(throttled.body).toMatchObject({
        type: 'https://api.borsa.ro/problems/too-many-requests',
        title: 'Too Many Requests',
        status: 429,
      });
    } finally {
      await instance.close();
    }
  });

  it('mounts /api/docs and /api/docs-json only in development and returns 404 in production', async () => {
    const devInstance = await createConfiguredTestApp({
      ...baseEnv,
      NODE_ENV: 'development',
    });

    try {
      const docsUi = await request(devInstance.app.getHttpServer())
        .get('/api/docs')
        .redirects(1)
        .expect(200);
      expect(docsUi.text).toContain('Swagger UI');

      const docsJson = await request(devInstance.app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      expect(docsJson.body).toMatchObject({
        openapi: '3.0.0',
        info: { title: 'Borșa.ro API' },
      });
    } finally {
      await devInstance.close();
    }

    const prodInstance = await createConfiguredTestApp({
      ...baseEnv,
      NODE_ENV: 'production',
    });

    try {
      await request(prodInstance.app.getHttpServer()).get('/api/docs').expect(404);
      await request(prodInstance.app.getHttpServer()).get('/api/docs-json').expect(404);
    } finally {
      await prodInstance.close();
    }
  });
});
