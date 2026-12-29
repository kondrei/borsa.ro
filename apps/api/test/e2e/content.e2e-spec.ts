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

describe('Chapter 3 Content (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_content_e2e')
      .withUsername('borsa')
      .withPassword('borsa_content_e2e_pass')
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
      JWT_ACCESS_SECRET: 'e2e-content-access-secret-minimum-32-characters-long',
      JWT_REFRESH_SECRET: 'e2e-content-refresh-secret-minimum-32-characters-long',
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

  it('enforces RBAC, CRUD, locale fallback, state machine transitions, and chained 301 slug redirects', async () => {
    const testApp = await createTestApp(baseEnv);

    try {
      const server = testApp.app.getHttpServer();
      const userRepo = testApp.dataSource.getRepository(UserEntity);

      // Unauthenticated write -> 401
      await request(server)
        .post('/api/v1/categories')
        .send({ slug: 'turism', nameRo: 'Turism' })
        .expect(401);

      // Register member, contributor, and moderator
      const memberReg = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'member@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Standard Member',
        })
        .expect(201);
      const memberToken = memberReg.body.tokens.accessToken as string;

      const contribReg = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'contrib@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Local Contributor',
        })
        .expect(201);
      await userRepo.update({ id: contribReg.body.user.id as number }, { role: 'contributor' });
      const contribLogin = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'contrib@borsa.ro', password: 'StrongPassword123!' })
        .expect(200);
      const contribToken = contribLogin.body.tokens.accessToken as string;

      const modReg = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'mod@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Chief Moderator',
        })
        .expect(201);
      await userRepo.update({ id: modReg.body.user.id as number }, { role: 'moderator' });
      const modLogin = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'mod@borsa.ro', password: 'StrongPassword123!' })
        .expect(200);
      const modToken = modLogin.body.tokens.accessToken as string;

      // Member forbidden from creating category -> 403
      await request(server)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ slug: 'turism', nameRo: 'Turism' })
        .expect(403);

      // Moderator creates category and tag
      const categoryRes = await request(server)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${modToken}`)
        .send({
          slug: 'turism',
          nameRo: 'Turism',
          nameEn: 'Tourism',
          nameIt: 'Turismo',
          sortOrder: 1,
        })
        .expect(201);
      const categoryId = categoryRes.body.id as number;
      expect(typeof categoryId).toBe('number');

      const tagRes = await request(server)
        .post('/api/v1/tags')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'schi', name: 'Schi' })
        .expect(201);
      const tagId = tagRes.body.id as number;
      expect(typeof tagId).toBe('number');

      // Duplicate category nameRo on create -> 409
      await request(server)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'turism-alt', nameRo: 'Turism' })
        .expect(409);

      // Create second category, duplicate nameRo on update -> 409, soft-delete frees nameRo
      const tempCatRes = await request(server)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'natura', nameRo: 'Natură' })
        .expect(201);
      const tempCatId = tempCatRes.body.id as number;

      await request(server)
        .patch(`/api/v1/categories/${tempCatId}`)
        .set('Authorization', `Bearer ${modToken}`)
        .send({ nameRo: 'Turism' })
        .expect(409);

      await request(server)
        .delete(`/api/v1/categories/${tempCatId}`)
        .set('Authorization', `Bearer ${modToken}`)
        .expect(200);

      const reusedCatRes = await request(server)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'natura-nou', nameRo: 'Natură' })
        .expect(201);
      await request(server)
        .delete(`/api/v1/categories/${reusedCatRes.body.id as number}`)
        .set('Authorization', `Bearer ${modToken}`)
        .expect(200);

      // Duplicate tag name on create -> 409
      await request(server)
        .post('/api/v1/tags')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'schi-alt', name: 'Schi' })
        .expect(409);

      // Create second tag, duplicate name on update -> 409, soft-delete frees name
      const tempTagRes = await request(server)
        .post('/api/v1/tags')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'drumetii', name: 'Drumeții' })
        .expect(201);
      const tempTagId = tempTagRes.body.id as number;

      await request(server)
        .patch(`/api/v1/tags/${tempTagId}`)
        .set('Authorization', `Bearer ${modToken}`)
        .send({ name: 'Schi' })
        .expect(409);

      await request(server)
        .delete(`/api/v1/tags/${tempTagId}`)
        .set('Authorization', `Bearer ${modToken}`)
        .expect(200);

      const reusedTagRes = await request(server)
        .post('/api/v1/tags')
        .set('Authorization', `Bearer ${modToken}`)
        .send({ slug: 'drumetii-nou', name: 'Drumeții' })
        .expect(201);
      await request(server)
        .delete(`/api/v1/tags/${reusedTagRes.body.id as number}`)
        .set('Authorization', `Bearer ${modToken}`)
        .expect(200);

      // Public categories & tags list
      const categoriesList = await request(server).get('/api/v1/categories').expect(200);
      expect(categoriesList.body.items).toHaveLength(1);

      // Contributor uploads a cover media asset
      const mediaRes = await request(server)
        .post('/api/v1/media/presign')
        .set('Authorization', `Bearer ${contribToken}`)
        .send({
          filename: 'telegondola.webp',
          mimeType: 'image/webp',
          sizeBytes: 85000,
        })
        .expect(201);
      const coverMediaId = mediaRes.body.asset.id as number;
      expect(typeof coverMediaId).toBe('number');

      // Missing default Romanian ("ro") translation -> 400
      await request(server)
        .post('/api/v1/articles')
        .set('Authorization', `Bearer ${contribToken}`)
        .send({
          slug: 'telegondola-borsa',
          translations: [{ locale: 'en', title: 'Borsa Gondola', body: 'English only body.' }],
        })
        .expect(400);

      // Unknown field -> 400
      await request(server)
        .post('/api/v1/articles')
        .set('Authorization', `Bearer ${contribToken}`)
        .send({
          slug: 'telegondola-borsa',
          unknownProp: 'nope',
          translations: [{ locale: 'ro', title: 'Telegondola Borșa', body: 'Conținut în română.' }],
        })
        .expect(400);

      // Contributor creates draft article with ro + en translations
      const createRes = await request(server)
        .post('/api/v1/articles')
        .set('Authorization', `Bearer ${contribToken}`)
        .send({
          slug: 'telegondola-borsa',
          categoryId,
          coverMediaId,
          tagIds: [tagId],
          translations: [
            {
              locale: 'ro',
              title: 'Telegondola Borșa',
              excerpt: 'Ghid complet pentru turiști',
              body: 'Detalii complete despre instalația pe cablu.',
            },
            {
              locale: 'en',
              title: 'Borsa Gondola',
              excerpt: 'Complete visitor guide',
              body: 'Full details about the cable car.',
            },
          ],
        })
        .expect(201);

      const articleId = createRes.body.id as number;
      expect(typeof articleId).toBe('number');
      expect(createRes.body.status).toBe('draft');
      expect(createRes.body.tags).toHaveLength(1);

      // Draft article is not publicly visible -> 404
      await request(server).get('/api/v1/articles/by-slug/telegondola-borsa').expect(404);

      // Contributor cannot publish -> 403
      await request(server)
        .patch(`/api/v1/articles/${articleId}/status`)
        .set('Authorization', `Bearer ${contribToken}`)
        .send({ status: 'published' })
        .expect(403);

      // Illegal transition draft -> archived -> 409
      await request(server)
        .patch(`/api/v1/articles/${articleId}/status`)
        .set('Authorization', `Bearer ${modToken}`)
        .send({ status: 'archived' })
        .expect(409);

      // Moderator publishes article -> 200
      const publishRes = await request(server)
        .patch(`/api/v1/articles/${articleId}/status`)
        .set('Authorization', `Bearer ${modToken}`)
        .send({ status: 'published' })
        .expect(200);
      expect(publishRes.body.status).toBe('published');
      expect(publishRes.body.publishedAt).toBeTruthy();

      // Public list with filters & locale fallback
      const listEn = await request(server)
        .get('/api/v1/articles?locale=en&categorySlug=turism&tagSlug=schi')
        .expect(200);
      expect(listEn.body.meta.totalItems).toBe(1);
      expect(listEn.body.items[0].resolvedLocale).toBe('en');
      expect(listEn.body.items[0].isFallbackLocale).toBe(false);
      expect(listEn.body.items[0].translation.title).toBe('Borsa Gondola');

      const resolveIt = await request(server)
        .get('/api/v1/articles/by-slug/telegondola-borsa?locale=it')
        .expect(200);
      expect(resolveIt.body.kind).toBe('article');
      expect(resolveIt.body.article.requestedLocale).toBe('it');
      expect(resolveIt.body.article.resolvedLocale).toBe('ro');
      expect(resolveIt.body.article.isFallbackLocale).toBe(true);

      // Rename slug twice: telegondola-borsa -> telegondola-olimpica -> telegondola-olimpica-borsa
      await request(server)
        .patch(`/api/v1/articles/${articleId}`)
        .set('Authorization', `Bearer ${contribToken}`)
        .send({ slug: 'telegondola-olimpica' })
        .expect(200);

      await request(server)
        .patch(`/api/v1/articles/${articleId}`)
        .set('Authorization', `Bearer ${contribToken}`)
        .send({ slug: 'telegondola-olimpica-borsa' })
        .expect(200);

      // Both old slugs resolve directly to final slug with 301 metadata
      const redirect1 = await request(server)
        .get('/api/v1/articles/by-slug/telegondola-borsa?locale=en')
        .expect(200);
      expect(redirect1.body).toEqual({
        kind: 'redirect',
        statusCode: 301,
        fromSlug: 'telegondola-borsa',
        toSlug: 'telegondola-olimpica-borsa',
        location: '/api/v1/articles/by-slug/telegondola-olimpica-borsa?locale=en',
      });

      const redirect2 = await request(server)
        .get('/api/v1/articles/by-slug/telegondola-olimpica')
        .expect(200);
      expect(redirect2.body).toEqual({
        kind: 'redirect',
        statusCode: 301,
        fromSlug: 'telegondola-olimpica',
        toSlug: 'telegondola-olimpica-borsa',
        location: '/api/v1/articles/by-slug/telegondola-olimpica-borsa',
      });

      // Archive article -> 200, then archived -> published -> 409
      const archiveRes = await request(server)
        .patch(`/api/v1/articles/${articleId}/status`)
        .set('Authorization', `Bearer ${modToken}`)
        .send({ status: 'archived' })
        .expect(200);
      expect(archiveRes.body.status).toBe('archived');
      expect(archiveRes.body.archivedAt).toBeTruthy();

      await request(server)
        .patch(`/api/v1/articles/${articleId}/status`)
        .set('Authorization', `Bearer ${modToken}`)
        .send({ status: 'published' })
        .expect(409);

      // Archived article is no longer publicly resolvable
      await request(server).get('/api/v1/articles/by-slug/telegondola-olimpica-borsa').expect(404);
    } finally {
      await testApp.close();
    }
  }, 60000);
});
