import 'reflect-metadata';
import { CONTENT_LOCALE, EVENT_CATEGORY, EVENT_STATUS, USER_ROLE } from '@borsa/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';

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

describe('Chapter 5 Events (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_events_e2e')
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
      CONDITIONS_SCHEDULER_ENABLED: 'false',
    };
  }, 120000);

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('enforces auth, RBAC, ownership policies, strict validation, state machine, and Europe/Bucharest this-weekend filtering', async () => {
    const ctx = await createTestApp(baseEnv);

    try {
      const server = ctx.app.getHttpServer();
      const userRepo = ctx.dataSource.getRepository(UserEntity);

      const member = await registerUser(server, 'member-ev@borsa.ro', 'MemberPass123!', 'Member');
      const contrib1Reg = await registerUser(
        server,
        'contrib1-ev@borsa.ro',
        'ContribPass123!',
        'Contributor One',
      );
      const contrib2Reg = await registerUser(
        server,
        'contrib2-ev@borsa.ro',
        'ContribPass123!',
        'Contributor Two',
      );
      const modReg = await registerUser(server, 'mod-ev@borsa.ro', 'ModPass123!', 'Moderator');

      await userRepo.update({ id: contrib1Reg.id }, { role: USER_ROLE.CONTRIBUTOR });
      await userRepo.update({ id: contrib2Reg.id }, { role: USER_ROLE.CONTRIBUTOR });
      await userRepo.update({ id: modReg.id }, { role: USER_ROLE.MODERATOR });

      const contrib1 = await loginUser(server, 'contrib1-ev@borsa.ro', 'ContribPass123!');
      const contrib2 = await loginUser(server, 'contrib2-ev@borsa.ro', 'ContribPass123!');
      const moderator = await loginUser(server, 'mod-ev@borsa.ro', 'ModPass123!');

      // 1. Unauthenticated write -> 401
      await request(server).post('/api/v1/events').send({}).expect(401);

      // 2. Member role -> 403
      await request(server)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${member.accessToken}`)
        .send({
          slug: 'member-forbidden-event',
          category: EVENT_CATEGORY.CONCERT,
          startsAt: '2026-01-17T10:00:00.000Z',
          endsAt: '2026-01-17T14:00:00.000Z',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Concert test',
              description: 'Descriere detaliată pentru concertul de test.',
            },
          ],
        })
        .expect(403);

      // 3. Unknown field -> 400
      await request(server)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({
          slug: 'strict-validation-event',
          category: EVENT_CATEGORY.CONCERT,
          startsAt: '2026-01-17T10:00:00.000Z',
          endsAt: '2026-01-17T14:00:00.000Z',
          unexpectedField: 'nope',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Concert test',
              description: 'Descriere detaliată pentru concertul de test.',
            },
          ],
        })
        .expect(400);

      // 4. Create weekend event (Saturday 2026-01-17 12:00 EET = 10:00Z .. 18:00 EET = 16:00Z)
      const weekendRes = await request(server)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({
          slug: 'festival-iarna-borsa',
          category: EVENT_CATEGORY.FESTIVAL,
          startsAt: '2026-01-17T10:00:00.000Z',
          endsAt: '2026-01-17T16:00:00.000Z',
          isFeatured: true,
          venueName: 'Complex Turistic Borșa',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Festivalul Iernii Borșa',
              summary: 'Muzică tradițională și sporturi de iarnă.',
              description: 'Un weekend dedicat tradițiilor maramureșene și schiului la Borșa.',
            },
            {
              locale: CONTENT_LOCALE.EN,
              title: 'Borșa Winter Festival',
              summary: 'Traditional music and winter sports.',
              description: 'A weekend dedicated to Maramureș traditions and skiing in Borșa.',
            },
          ],
        })
        .expect(201);

      const weekendEventId = weekendRes.body.id as number;
      expect(weekendRes.body.status).toBe(EVENT_STATUS.DRAFT);

      // 5. Ownership policy: contrib2 cannot edit contrib1's event -> 403
      await request(server)
        .patch(`/api/v1/events/${weekendEventId}`)
        .set('Authorization', `Bearer ${contrib2.accessToken}`)
        .send({ venueName: 'Hijacked Venue' })
        .expect(403);

      // 6. Illegal state transition: draft -> cancelled -> 409
      await request(server)
        .patch(`/api/v1/events/${weekendEventId}/status`)
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({ status: EVENT_STATUS.CANCELLED })
        .expect(409);

      // 7. Publish weekend event
      const publishedRes = await request(server)
        .patch(`/api/v1/events/${weekendEventId}/status`)
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({ status: EVENT_STATUS.PUBLISHED })
        .expect(200);
      expect(publishedRes.body.status).toBe(EVENT_STATUS.PUBLISHED);
      expect(publishedRes.body.publishedAt).toBeTruthy();

      // 8. Illegal transition: published -> draft -> 409
      await request(server)
        .patch(`/api/v1/events/${weekendEventId}/status`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send({ status: EVENT_STATUS.DRAFT })
        .expect(409);

      // 9. Create an event right BEFORE Friday 17:00 EET (ends Fri 16:30 EET = 14:30Z) and publish it
      const beforeRes = await request(server)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({
          slug: 'atelier-vineri-dimineata',
          category: EVENT_CATEGORY.CULTURAL,
          startsAt: '2026-01-16T08:00:00.000Z',
          endsAt: '2026-01-16T14:30:00.000Z',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Atelier Vineri Dimineața',
              description: 'Se termină înainte de ora 17:00 EET vineri.',
            },
          ],
        })
        .expect(201);

      await request(server)
        .patch(`/api/v1/events/${beforeRes.body.id as number}/status`)
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({ status: EVENT_STATUS.PUBLISHED })
        .expect(200);

      // 10. Create an event starting Monday 00:30 EET (= Sunday 22:30Z) and publish it
      const mondayRes = await request(server)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({
          slug: 'eveniment-luni-noapte',
          category: EVENT_CATEGORY.SPORT,
          startsAt: '2026-01-18T22:30:00.000Z',
          endsAt: '2026-01-19T01:00:00.000Z',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Eveniment Luni Noapte',
              description: 'Începe luni la 00:30 ora României, în afara weekendului.',
            },
          ],
        })
        .expect(201);

      await request(server)
        .patch(`/api/v1/events/${mondayRes.body.id as number}/status`)
        .set('Authorization', `Bearer ${contrib1.accessToken}`)
        .send({ status: EVENT_STATUS.PUBLISHED })
        .expect(200);

      // 11. Query this-weekend with referenceAt = Wed 2026-01-14T10:00:00.000Z (Europe/Bucharest window: Fri 15:00Z .. Sun 21:59:59.999Z)
      const thisWeekendRes = await request(server)
        .get('/api/v1/events/this-weekend')
        .query({ referenceAt: '2026-01-14T10:00:00.000Z', locale: CONTENT_LOCALE.EN })
        .expect(200);

      expect(thisWeekendRes.body.items).toHaveLength(1);
      expect(thisWeekendRes.body.items[0].slug).toBe('festival-iarna-borsa');
      expect(thisWeekendRes.body.items[0].resolvedLocale).toBe(CONTENT_LOCALE.EN);
      expect(thisWeekendRes.body.items[0].translation.title).toBe('Borșa Winter Festival');

      // 12. Locale fallback: requesting 'it' falls back to 'ro'
      const slugRes = await request(server)
        .get('/api/v1/events/by-slug/festival-iarna-borsa')
        .query({ locale: CONTENT_LOCALE.IT })
        .expect(200);

      expect(slugRes.body.requestedLocale).toBe(CONTENT_LOCALE.IT);
      expect(slugRes.body.resolvedLocale).toBe(CONTENT_LOCALE.RO);
      expect(slugRes.body.translation.title).toBe('Festivalul Iernii Borșa');

      // 13. Moderator can soft-delete contrib1's event via bypass role
      await request(server)
        .delete(`/api/v1/events/${weekendEventId}`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .expect(200);

      await request(server).get('/api/v1/events/by-slug/festival-iarna-borsa').expect(404);
    } finally {
      await ctx.close();
    }
  });
});
