import 'reflect-metadata';
import {
  ARTICLE_STATUS,
  BUSINESS_STATUS,
  BUSINESS_TYPE,
  CONTENT_LOCALE,
  EVENT_CATEGORY,
  EVENT_STATUS,
  SEARCH_ENTITY_TYPE,
  USER_ROLE,
} from '@borsa/shared';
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

describe('Chapter 7 Unified Search (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_search_e2e')
      .withUsername('borsa')
      .withPassword('borsa_test_pw')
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
      THROTTLE_DEFAULT_LIMIT: '300',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '300',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '100',
      JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-chars-0001',
      JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-chars-0002',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
      CONDITIONS_SCHEDULER_ENABLED: 'false',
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
  });

  afterAll(async () => {
    await container.stop();
  });

  it('searches across published articles, businesses, and events with Romanian diacritics folding and relevance ranking', async () => {
    const ctx = await createTestApp(baseEnv);

    try {
      const server = ctx.app.getHttpServer();

      // Register and promote an admin to seed published and draft items via the real API
      const registerRes = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'search-admin@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Search Admin',
        })
        .expect(201);

      await ctx.dataSource
        .getRepository(UserEntity)
        .update({ id: registerRes.body.user.id as number }, { role: USER_ROLE.ADMIN });

      const loginRes = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'search-admin@borsa.ro', password: 'StrongPassword123!' })
        .expect(200);
      const adminToken = loginRes.body.tokens.accessToken as string;

      // 1. Published article with diacritics in title (weight A)
      const articleTitleRes = await request(server)
        .post('/api/v1/articles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          slug: 'partia-olimpica-borsa-ghid',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Pârtia Olimpică Borșa — Ghid complet de schi',
              excerpt: 'Tot ce trebuie să știi despre instalația de telegondolă.',
              body: 'Pârtia Olimpică din Borșa oferă condiții excelente pentru sporturile de iarnă în Maramureș.',
            },
            {
              locale: CONTENT_LOCALE.EN,
              title: 'Borsa Olympic Ski Slope Complete Guide',
              excerpt: 'Everything you need to know about the gondola lift.',
              body: 'The Olympic ski slope in Borsa offers great winter sports conditions.',
            },
          ],
        })
        .expect(201);

      await request(server)
        .patch(`/api/v1/articles/${articleTitleRes.body.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: ARTICLE_STATUS.PUBLISHED })
        .expect(200);

      // 2. Published article mentioning "Pârtia" only in body (weight C) — should rank lower
      const articleBodyRes = await request(server)
        .post('/api/v1/articles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          slug: 'trasee-pietrosul-rodnei',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Trasee montane spre Pietrosul Rodnei',
              excerpt: 'Sfaturi de siguranță pentru drumeții de vară.',
              body: 'Iarna turiștii aleg adesea pârtia din Borșa pentru schi alpin.',
            },
          ],
        })
        .expect(201);

      await request(server)
        .patch(`/api/v1/articles/${articleBodyRes.body.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: ARTICLE_STATUS.PUBLISHED })
        .expect(200);

      // 3. Draft article — must NEVER appear in search results
      await request(server)
        .post('/api/v1/articles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          slug: 'ciorna-partia-olimpica',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Pârtia Olimpică Borșa ciornă nepublicată',
              excerpt: 'Nu trebuie să apară în căutare.',
              body: 'Conținut nepublicat despre pârtia olimpică din Borșa.',
            },
          ],
        })
        .expect(201);

      // 4. Published business listing with diacritics
      const businessRes = await request(server)
        .post('/api/v1/businesses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          slug: 'cabana-partia-borsa',
          businessType: BUSINESS_TYPE.ACCOMMODATION,
          address: 'Strada Telegondolei 12, Borșa',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              name: 'Cabana Pârtia Borșa',
              shortDescription: 'Cazare tradițională chiar lângă pârtia de schi.',
              description: 'Cabana oferă camere confortabile la doi pași de Pârtia Olimpică Borșa.',
            },
          ],
        })
        .expect(201);

      await request(server)
        .patch(`/api/v1/businesses/${businessRes.body.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: BUSINESS_STATUS.PUBLISHED })
        .expect(200);

      // 5. Published event with diacritics
      const eventRes = await request(server)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          slug: 'cupa-partia-borsa-2026',
          category: EVENT_CATEGORY.SPORT,
          startsAt: '2026-12-28T09:00:00.000Z',
          endsAt: '2026-12-28T17:00:00.000Z',
          translations: [
            {
              locale: CONTENT_LOCALE.RO,
              title: 'Cupa de Schi Pârtia Borșa',
              summary: 'Competiție anuală de schi alpin în Maramureș.',
              description: 'Participanți din toată țara concurează pe Pârtia Olimpică din Borșa.',
            },
          ],
        })
        .expect(201);

      await request(server)
        .patch(`/api/v1/events/${eventRes.body.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: EVENT_STATUS.PUBLISHED })
        .expect(200);

      // Query WITHOUT diacritics ("Partia Borsa") must match all 4 published items & exclude draft
      const noDiacriticsRes = await request(server)
        .get('/api/v1/search')
        .query({ q: 'Partia Borsa' })
        .expect(200);

      expect(noDiacriticsRes.body.query).toBe('Partia Borsa');
      expect(noDiacriticsRes.body.meta.totalItems).toBe(4);
      const slugs = (noDiacriticsRes.body.items as Array<{ slug: string }>).map(
        (item) => item.slug,
      );
      expect(slugs).toContain('partia-olimpica-borsa-ghid');
      expect(slugs).toContain('trasee-pietrosul-rodnei');
      expect(slugs).toContain('cabana-partia-borsa');
      expect(slugs).toContain('cupa-partia-borsa-2026');
      expect(slugs).not.toContain('ciorna-partia-olimpica');

      // Title match (weight A) must rank strictly higher than body-only match (weight C)
      const titleHit = (noDiacriticsRes.body.items as Array<{ slug: string; rank: number }>).find(
        (item) => item.slug === 'partia-olimpica-borsa-ghid',
      );
      const bodyHit = (noDiacriticsRes.body.items as Array<{ slug: string; rank: number }>).find(
        (item) => item.slug === 'trasee-pietrosul-rodnei',
      );
      expect(titleHit).toBeDefined();
      expect(bodyHit).toBeDefined();
      expect((titleHit?.rank ?? 0) > (bodyHit?.rank ?? 0)).toBe(true);

      // Query WITH modern diacritics and legacy cedilla must return the same count
      const diacriticsRes = await request(server)
        .get('/api/v1/search')
        .query({ q: 'Pârtia Borșa' })
        .expect(200);
      expect(diacriticsRes.body.meta.totalItems).toBe(4);

      const cedillaRes = await request(server)
        .get('/api/v1/search')
        .query({ q: 'Pârtia Borşa' })
        .expect(200);
      expect(cedillaRes.body.meta.totalItems).toBe(4);

      // Filter by types=business,event
      const filteredRes = await request(server)
        .get('/api/v1/search')
        .query({ q: 'Partia Borsa', types: 'business,event' })
        .expect(200);
      expect(filteredRes.body.meta.totalItems).toBe(2);
      const filteredTypes = (filteredRes.body.items as Array<{ type: string }>).map(
        (item) => item.type,
      );
      expect(filteredTypes).toContain(SEARCH_ENTITY_TYPE.BUSINESS);
      expect(filteredTypes).toContain(SEARCH_ENTITY_TYPE.EVENT);
      expect(filteredTypes).not.toContain(SEARCH_ENTITY_TYPE.ARTICLE);

      // Locale preference + Romanian fallback
      const enRes = await request(server)
        .get('/api/v1/search')
        .query({ q: 'Borsa', locale: CONTENT_LOCALE.EN })
        .expect(200);
      const enArticle = (enRes.body.items as Array<{ slug: string; locale: string }>).find(
        (item) => item.slug === 'partia-olimpica-borsa-ghid',
      );
      expect(enArticle?.locale).toBe(CONTENT_LOCALE.EN);

      // Unknown query parameter rejected with 400 (z.strictObject)
      await request(server)
        .get('/api/v1/search')
        .query({ q: 'Borsa', unexpectedParam: 'bad' })
        .expect(400);
    } finally {
      await ctx.close();
    }
  });
});
