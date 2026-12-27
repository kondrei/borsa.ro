import 'reflect-metadata';
import { USER_ROLE } from '@borsa/shared';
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
): Promise<{ readonly id: number; readonly role: string; readonly accessToken: string }> {
  const res = await request(server)
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(200);

  return {
    id: res.body.user.id as number,
    role: res.body.user.role as string,
    accessToken: res.body.tokens.accessToken as string,
  };
}

describe('Chapter 4 Directory & Maps (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_directory_e2e')
      .withUsername('borsa')
      .withPassword('borsa_directory_e2e_pass')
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
      JWT_ACCESS_SECRET: 'e2e-directory-access-secret-minimum-32-characters-long',
      JWT_REFRESH_SECRET: 'e2e-directory-refresh-secret-minimum-32-characters-long',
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

  it('enforces directory filtering, bounding-box queries, BusinessOwnershipPolicy, and claim approval role promotion', async () => {
    const testApp = await createTestApp(baseEnv);

    try {
      const server = testApp.app.getHttpServer();
      const userRepo = testApp.dataSource.getRepository(UserEntity);

      // Unauthenticated write -> 401
      await request(server)
        .post('/api/v1/places')
        .send({
          slug: 'unauth-place',
          category: 'trail',
          nameRo: 'Traseu Test',
          latitude: 47.65,
          longitude: 24.66,
        })
        .expect(401);

      // Register moderator + two members
      const modReg = await registerUser(
        server,
        'mod-dir@borsa.ro',
        'ModeratorPass123!',
        'Directory Moderator',
      );
      await userRepo.update({ id: modReg.id }, { role: USER_ROLE.MODERATOR });
      const mod = await loginUser(server, 'mod-dir@borsa.ro', 'ModeratorPass123!');

      const claimantA = await registerUser(
        server,
        'claimant-a@borsa.ro',
        'ClaimantAPass123!',
        'Claimant A',
      );
      const claimantB = await registerUser(
        server,
        'claimant-b@borsa.ro',
        'ClaimantBPass123!',
        'Claimant B',
      );

      // Standard member cannot create a place -> 403
      await request(server)
        .post('/api/v1/places')
        .set('Authorization', `Bearer ${claimantA.accessToken}`)
        .send({
          slug: 'member-place',
          category: 'trail',
          nameRo: 'Traseu Interzis',
          latitude: 47.65,
          longitude: 24.66,
        })
        .expect(403);

      // Unknown field rejected by z.strictObject -> 400
      await request(server)
        .post('/api/v1/places')
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({
          slug: 'bad-field-place',
          category: 'trail',
          nameRo: 'Traseu Invalid',
          latitude: 47.65,
          longitude: 24.66,
          injectedField: true,
        })
        .expect(400);

      // Create two places (one inside Borșa center bbox, one further south near Cascada Cailor)
      const cascadaPlaceRes = await request(server)
        .post('/api/v1/places')
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({
          slug: 'cascada-cailor',
          category: 'trail',
          nameRo: 'Cascada Cailor',
          nameEn: 'Horses Waterfall',
          descriptionRo: 'Cea mai înaltă cascadă din România.',
          latitude: 47.5881,
          longitude: 24.8126,
          elevationMeters: 1300,
          isPublished: true,
        })
        .expect(201);

      const cascadaPlaceId = cascadaPlaceRes.body.id as number;

      await request(server)
        .post('/api/v1/places')
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({
          slug: 'telegondola-borsa',
          category: 'ski',
          nameRo: 'Telegondola Borșa',
          latitude: 47.6195,
          longitude: 24.8012,
          elevationMeters: 850,
          isPublished: true,
        })
        .expect(201);

      // Bounding-box query on places (only cascada-cailor in southern box)
      const bboxPlacesRes = await request(server)
        .get('/api/v1/places')
        .query({
          minLat: '47.58',
          maxLat: '47.60',
          minLng: '24.80',
          maxLng: '24.83',
          locale: 'en',
        })
        .expect(200);

      expect(bboxPlacesRes.body.items).toHaveLength(1);
      expect(bboxPlacesRes.body.items[0].slug).toBe('cascada-cailor');
      expect(bboxPlacesRes.body.items[0].name).toBe('Horses Waterfall');
      expect(bboxPlacesRes.body.items[0].resolvedLocale).toBe('en');
      expect(bboxPlacesRes.body.items[0].isFallbackLocale).toBe(false);

      // Partial bounding-box rejected -> 400
      await request(server)
        .get('/api/v1/places')
        .query({ minLat: '47.58', maxLat: '47.60' })
        .expect(400);

      // Create two businesses: featured accommodation + non-featured local producer
      const pensionRes = await request(server)
        .post('/api/v1/businesses')
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({
          slug: 'pensiunea-rodna',
          businessType: 'accommodation',
          placeId: cascadaPlaceId,
          address: 'Str. Victoriei 42, Borșa',
          phone: '+40 740 111 222',
          latitude: 47.6542,
          longitude: 24.6634,
          priceTier: 2,
          isFeatured: true,
          openingHours: {
            mon: { closed: false, open24h: true, ranges: [] },
            sun: { closed: false, open24h: false, ranges: [{ open: '08:00', close: '22:00' }] },
            note: 'Recepție non-stop în sezon',
          },
          translations: [
            {
              locale: 'ro',
              name: 'Pensiunea Rodna',
              shortDescription: 'Cazare tradițională în Borșa.',
              description: 'Pensiune familială cu vedere spre Munții Rodnei.',
            },
            {
              locale: 'en',
              name: 'Rodna Guesthouse',
              shortDescription: 'Traditional accommodation in Borșa.',
              description: 'Family guesthouse overlooking the Rodna Mountains.',
            },
          ],
        })
        .expect(201);

      const pensionId = pensionRes.body.id as number;
      expect(pensionRes.body.status).toBe('draft');
      expect(pensionRes.body.isFeatured).toBe(true);

      const producerRes = await request(server)
        .post('/api/v1/businesses')
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({
          slug: 'stana-prislop',
          businessType: 'producer',
          address: 'Zona Pasul Prislop, Borșa',
          latitude: 47.6085,
          longitude: 24.8551,
          priceTier: 1,
          isFeatured: false,
          translations: [
            {
              locale: 'ro',
              name: 'Stâna Prislop',
              description: 'Brânzeturi tradiționale maramureșene.',
            },
          ],
        })
        .expect(201);

      const producerId = producerRes.body.id as number;

      // Draft business is not visible publicly
      await request(server).get('/api/v1/businesses/by-slug/pensiunea-rodna').expect(404);

      // Illegal state transition draft -> suspended => 409
      await request(server)
        .patch(`/api/v1/businesses/${pensionId}/status`)
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({ status: 'suspended' })
        .expect(409);

      // Publish both businesses
      await request(server)
        .patch(`/api/v1/businesses/${pensionId}/status`)
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({ status: 'published' })
        .expect(200);

      await request(server)
        .patch(`/api/v1/businesses/${producerId}/status`)
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({ status: 'published' })
        .expect(200);

      // Filter by businessType=producer + locale=it fallback -> ro
      const producerListRes = await request(server)
        .get('/api/v1/businesses')
        .query({ businessType: 'producer', locale: 'it' })
        .expect(200);

      expect(producerListRes.body.items).toHaveLength(1);
      expect(producerListRes.body.items[0].slug).toBe('stana-prislop');
      expect(producerListRes.body.items[0].resolvedLocale).toBe('ro');
      expect(producerListRes.body.items[0].isFallbackLocale).toBe(true);

      // Filter by isFeatured=true and bounding box around Borșa center
      const featuredBboxRes = await request(server)
        .get('/api/v1/businesses')
        .query({
          isFeatured: 'true',
          minLat: '47.64',
          maxLat: '47.67',
          minLng: '24.64',
          maxLng: '24.69',
          locale: 'en',
        })
        .expect(200);

      expect(featuredBboxRes.body.items).toHaveLength(1);
      expect(featuredBboxRes.body.items[0].slug).toBe('pensiunea-rodna');
      expect(featuredBboxRes.body.items[0].translation.name).toBe('Rodna Guesthouse');

      // Before claiming: claimantA cannot update unowned business -> 403
      await request(server)
        .patch(`/api/v1/businesses/${pensionId}`)
        .set('Authorization', `Bearer ${claimantA.accessToken}`)
        .send({ phone: '+40 740 000 000' })
        .expect(403);

      // Both claimantA and claimantB submit competing claims
      const claimARes = await request(server)
        .post('/api/v1/business-claims')
        .set('Authorization', `Bearer ${claimantA.accessToken}`)
        .send({
          businessListingId: pensionId,
          evidenceNote: 'Administrator Pensiunea Rodna, CUI RO12345678.',
        })
        .expect(201);

      const claimAId = claimARes.body.id as number;

      // Duplicate pending claim by claimantA -> 409
      await request(server)
        .post('/api/v1/business-claims')
        .set('Authorization', `Bearer ${claimantA.accessToken}`)
        .send({
          businessListingId: pensionId,
          evidenceNote: 'Duplicate pending claim attempt for listing.',
        })
        .expect(409);

      const claimBRes = await request(server)
        .post('/api/v1/business-claims')
        .set('Authorization', `Bearer ${claimantB.accessToken}`)
        .send({
          businessListingId: pensionId,
          evidenceNote: 'Competing claim from another user account.',
        })
        .expect(201);

      const claimBId = claimBRes.body.id as number;

      // Moderator approves claimA -> promotes claimantA to business_owner and auto-rejects claimB
      const approvedRes = await request(server)
        .patch(`/api/v1/business-claims/${claimAId}/review`)
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({ decision: 'approved', reviewNote: 'Verified ownership documents.' })
        .expect(200);

      expect(approvedRes.body.status).toBe('approved');
      expect(approvedRes.body.reviewedByUserId).toBe(mod.id);

      // Re-reviewing an already approved claim -> 409
      await request(server)
        .patch(`/api/v1/business-claims/${claimAId}/review`)
        .set('Authorization', `Bearer ${mod.accessToken}`)
        .send({ decision: 'rejected' })
        .expect(409);

      // Verify claimantB's competing claim was automatically rejected
      const claimantBMine = await request(server)
        .get('/api/v1/business-claims/mine')
        .set('Authorization', `Bearer ${claimantB.accessToken}`)
        .expect(200);

      const claimBRecord = (claimantBMine.body.items as Array<{ id: number; status: string }>).find(
        (item) => item.id === claimBId,
      );
      expect(claimBRecord?.status).toBe('rejected');

      // Verify claimantA was promoted to business_owner in DB and JWT on re-login
      const ownerLogin = await loginUser(server, 'claimant-a@borsa.ro', 'ClaimantAPass123!');
      expect(ownerLogin.role).toBe(USER_ROLE.BUSINESS_OWNER);

      // Now claimantA (owner) CAN update their own business listing
      const ownerPatchRes = await request(server)
        .patch(`/api/v1/businesses/${pensionId}`)
        .set('Authorization', `Bearer ${ownerLogin.accessToken}`)
        .send({ phone: '+40 740 999 888' })
        .expect(200);

      expect(ownerPatchRes.body.phone).toBe('+40 740 999 888');
      expect(ownerPatchRes.body.ownerId).toBe(claimantA.id);
      expect(ownerPatchRes.body.isVerified).toBe(true);

      // Owner cannot call moderation-only endpoint -> 403
      await request(server)
        .patch(`/api/v1/businesses/${pensionId}/moderation`)
        .set('Authorization', `Bearer ${ownerLogin.accessToken}`)
        .send({ isFeatured: false })
        .expect(403);

      // Non-owner (claimantB) still cannot update claimantA's business -> 403
      await request(server)
        .patch(`/api/v1/businesses/${pensionId}`)
        .set('Authorization', `Bearer ${claimantB.accessToken}`)
        .send({ phone: '+40 700 000 000' })
        .expect(403);
    } finally {
      await testApp.close();
    }
  }, 60000);
});
