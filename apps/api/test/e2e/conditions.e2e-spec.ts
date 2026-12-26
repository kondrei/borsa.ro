import 'reflect-metadata';
import { CONDITION_KIND, CONDITION_SEVERITY, CONDITION_SOURCE, USER_ROLE } from '@borsa/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';
import { ConditionSnapshotEntity } from '../../src/modules/conditions/entities/condition-snapshot.entity.js';
import { WeatherConditionStrategy } from '../../src/modules/conditions/strategies/weather-condition.strategy.js';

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
      moduleRef,
      dataSource: moduleRef.get(DataSource),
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

async function registerUser(
  server: ReturnType<NestExpressApplication['getHttpServer']>,
  email: string,
  password: string,
  displayName: string,
): Promise<{ readonly id: number; readonly accessToken: string }> {
  const res = await request(server)
    .post('/api/v1/auth/register')
    .send({ email, password, displayName })
    .expect(201);

  return {
    id: res.body.user.id as number,
    accessToken: res.body.tokens.accessToken as string,
  };
}

async function loginUser(
  server: ReturnType<NestExpressApplication['getHttpServer']>,
  email: string,
  password: string,
): Promise<{ readonly id: number; readonly accessToken: string }> {
  const res = await request(server)
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(200);

  return {
    id: res.body.user.id as number,
    accessToken: res.body.tokens.accessToken as string,
  };
}

describe('Chapter 5 Live Conditions (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_conditions_e2e')
      .withUsername('borsa')
      .withPassword('borsa_test_pw')
      .start();

    databaseUrl = container.getConnectionUri();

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

    baseEnv = {
      NODE_ENV: 'test',
      PORT: '3001',
      DATABASE_URL: databaseUrl,
      DB_SSL: 'false',
      DB_POOL_MAX: '5',
      CORS_ORIGINS: 'https://borsa.ro',
      TRUST_PROXY: 'false',
      LOG_LEVEL: 'silent',
      REQUEST_TIMEOUT_MS: '15000',
      THROTTLE_DEFAULT_TTL_MS: '60000',
      THROTTLE_DEFAULT_LIMIT: '500',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '500',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '100',
      JWT_ACCESS_SECRET: 'test-access-secret-must-be-at-least-32-chars-long',
      JWT_REFRESH_SECRET: 'test-refresh-secret-must-be-at-least-32-chars-long',
      CONDITIONS_CACHE_TTL_SECONDS: '3600',
      CONDITIONS_SCHEDULER_ENABLED: 'false',
    };
  }, 120000);

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('serves live conditions, falls back to cached snapshot with isStale: true on upstream outage, and enforces admin manual overrides', async () => {
    const originalFetch = globalThis.fetch;
    const globalFetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const targetUrl =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

      if (targetUrl.startsWith('https://api.open-meteo.com/')) {
        return new Response(
          JSON.stringify({
            current: {
              temperature_2m: 4.2,
              apparent_temperature: 2.1,
              wind_speed_10m: 11.5,
              precipitation: 0,
              snowfall: 0,
              snow_depth: 0.45,
              weather_code: 2,
              visibility: 10000,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return originalFetch(input, init);
    });

    const ctx = await createTestApp(baseEnv);

    try {
      const server = ctx.app.getHttpServer();
      const userRepo = ctx.dataSource.getRepository(UserEntity);
      const snapshotRepo = ctx.dataSource.getRepository(ConditionSnapshotEntity);

      // 1. Public overview populates and returns all 3 condition kinds
      const overviewRes = await request(server).get('/api/v1/conditions').expect(200);
      expect(overviewRes.headers['cache-control']).toBe('public, max-age=60');
      expect(overviewRes.body.timezone).toBe('Europe/Bucharest');
      expect(overviewRes.body.items).toHaveLength(3);
      for (const item of overviewRes.body.items as Array<{ isStale: boolean; source: string }>) {
        expect(item.isStale).toBe(false);
        expect(item.source).toBe(CONDITION_SOURCE.UPSTREAM);
      }

      // 2. Simulate TTL expiration + upstream outage on weather provider
      await snapshotRepo.update(
        { kind: CONDITION_KIND.WEATHER },
        { expiresAt: new Date(Date.now() - 60_000) },
      );

      const weatherStrategy = ctx.moduleRef.get(WeatherConditionStrategy);
      const fetchSpy = vi
        .spyOn(weatherStrategy, 'fetch')
        .mockRejectedValueOnce(new Error('Simulated weather API outage'));

      const staleRes = await request(server)
        .get(`/api/v1/conditions/${CONDITION_KIND.WEATHER}`)
        .expect(200);

      expect(staleRes.body.kind).toBe(CONDITION_KIND.WEATHER);
      expect(staleRes.body.isStale).toBe(true);
      expect(staleRes.body.lastError).toBe('Simulated weather API outage');
      expect(staleRes.body.summaryRo).toBeTruthy();

      fetchSpy.mockRestore();

      // 3. Auth & RBAC on admin override / refresh routes
      const member = await registerUser(server, 'member-cond@borsa.ro', 'MemberPass123!', 'Member');
      const adminReg = await registerUser(server, 'admin-cond@borsa.ro', 'AdminPass123!', 'Admin');
      await userRepo.update({ id: adminReg.id }, { role: USER_ROLE.ADMIN });
      const admin = await loginUser(server, 'admin-cond@borsa.ro', 'AdminPass123!');

      await request(server)
        .put(`/api/v1/conditions/${CONDITION_KIND.ROAD_PRISLOP}/override`)
        .send({})
        .expect(401);

      await request(server)
        .put(`/api/v1/conditions/${CONDITION_KIND.ROAD_PRISLOP}/override`)
        .set('Authorization', `Bearer ${member.accessToken}`)
        .send({
          severity: CONDITION_SEVERITY.WARNING,
          summaryRo: 'Încercare neautorizată',
          payload: { roadOpen: false },
          overrideReason: 'Test',
        })
        .expect(403);

      // Strict validation rejects unknown fields with 400
      await request(server)
        .put(`/api/v1/conditions/${CONDITION_KIND.ROAD_PRISLOP}/override`)
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({
          severity: CONDITION_SEVERITY.CRITICAL,
          summaryRo: 'Pasul Prislop blocat temporar de viscol.',
          payload: { roadOpen: false, chainsRequired: true },
          overrideReason: 'Avertizare CNAIR',
          unknownField: true,
        })
        .expect(400);

      // 4. Admin sets manual override for Pasul Prislop
      const overrideRes = await request(server)
        .put(`/api/v1/conditions/${CONDITION_KIND.ROAD_PRISLOP}/override`)
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({
          severity: CONDITION_SEVERITY.CRITICAL,
          summaryRo: 'Pasul Prislop blocat temporar de viscol.',
          summaryEn: 'Prislop Pass temporarily closed due to blizzard.',
          payload: { roadOpen: false, chainsRequired: true },
          overrideReason: 'Avertizare CNAIR Maramureș',
          ttlSeconds: 3600,
        })
        .expect(200);

      expect(overrideRes.body.isManualOverride).toBe(true);
      expect(overrideRes.body.source).toBe(CONDITION_SOURCE.MANUAL_OVERRIDE);
      expect(overrideRes.body.overriddenByUserId).toBe(admin.id);
      expect(overrideRes.body.isStale).toBe(false);

      // 5. Admin refresh preserves active manual override and refreshes weather back to fresh
      const refreshRes = await request(server)
        .post('/api/v1/conditions/refresh')
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({})
        .expect(200);

      const refreshedRoad = (
        refreshRes.body.items as Array<{ kind: string; isManualOverride: boolean }>
      ).find((item) => item.kind === CONDITION_KIND.ROAD_PRISLOP);
      const refreshedWeather = (
        refreshRes.body.items as Array<{ kind: string; isStale: boolean; lastError: string | null }>
      ).find((item) => item.kind === CONDITION_KIND.WEATHER);

      expect(refreshedRoad?.isManualOverride).toBe(true);
      expect(refreshedWeather?.isStale).toBe(false);
      expect(refreshedWeather?.lastError).toBeNull();

      // 6. Admin clears manual override -> returns to upstream source
      const clearedRes = await request(server)
        .delete(`/api/v1/conditions/${CONDITION_KIND.ROAD_PRISLOP}/override`)
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .expect(200);

      expect(clearedRes.body.isManualOverride).toBe(false);
      expect(clearedRes.body.source).toBe(CONDITION_SOURCE.UPSTREAM);
      expect(clearedRes.body.overriddenByUserId).toBeNull();
    } finally {
      globalFetchSpy.mockRestore();
      await ctx.close();
    }
  });
});
