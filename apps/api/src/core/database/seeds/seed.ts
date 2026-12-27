import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { USER_ROLE, USER_ROLES, USER_STATUS } from '@borsa/shared';
import { DataSource } from 'typeorm';
import { UserEntity } from '../../../modules/auth/entities/user.entity.js';
import { PasswordService } from '../../../modules/auth/password.service.js';
import { parseEnv } from '../../config/env.schema.js';
import { buildDataSourceOptions } from '../data-source.options.js';
import { SystemMetadataEntity } from './system-metadata.entity.js';

export interface BootstrapAdminOptions {
  readonly email: string;
  readonly password: string;
  readonly displayName?: string;
}

export interface SeedOptions {
  readonly bootstrapAdmin?: BootstrapAdminOptions;
}

export interface SeedResult {
  readonly seededKeys: readonly string[];
  readonly bootstrappedAdminEmail: string | null;
}

export async function runSeed(
  dataSource: DataSource,
  options: SeedOptions = {},
): Promise<SeedResult> {
  const metadataRepo = dataSource.getRepository(SystemMetadataEntity);

  const baselineEntries: ReadonlyArray<{
    readonly key: string;
    readonly value: Record<string, string | number | boolean | null | readonly string[]>;
  }> = [
    {
      key: 'foundation.schema_version',
      value: {
        chapter: 2,
        name: 'auth-and-rbac',
        initialized: true,
      },
    },
    {
      key: 'foundation.default_locale',
      value: {
        primary: 'ro',
        secondary: 'en',
      },
    },
    {
      key: 'auth.roles',
      value: {
        roles: USER_ROLES,
      },
    },
  ];

  let bootstrappedAdminEmail: string | null = null;
  const bootstrapAdmin = options.bootstrapAdmin;
  const passwordService = new PasswordService();
  const bootstrapPasswordHash = bootstrapAdmin
    ? await passwordService.hash(bootstrapAdmin.password)
    : null;

  await dataSource.transaction(async (manager) => {
    const repo = manager.getRepository(SystemMetadataEntity);
    await repo.upsert(
      baselineEntries.map((entry) => ({
        key: entry.key,
        value: entry.value,
      })),
      {
        conflictPaths: ['key'],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    if (bootstrapAdmin && bootstrapPasswordHash) {
      const normalizedEmail = bootstrapAdmin.email.trim().toLowerCase();
      const userRepo = manager.getRepository(UserEntity);
      const existingUser = await userRepo.findOneBy({ email: normalizedEmail });
      const now = new Date();

      if (existingUser) {
        const updates: Partial<UserEntity> = {
          role: USER_ROLE.ADMIN,
          status: USER_STATUS.ACTIVE,
          emailVerifiedAt: existingUser.emailVerifiedAt ?? now,
        };
        if (existingUser.passwordHash === null) {
          updates.passwordHash = bootstrapPasswordHash;
        }
        await userRepo
          .createQueryBuilder()
          .update(UserEntity)
          .set(updates)
          .where('id = :id', { id: existingUser.id })
          .execute();
      } else {
        const created = userRepo.create({
          email: normalizedEmail,
          passwordHash: bootstrapPasswordHash,
          displayName: bootstrapAdmin.displayName?.trim() || 'Borșa.ro Admin',
          role: USER_ROLE.ADMIN,
          status: USER_STATUS.ACTIVE,
          emailVerifiedAt: now,
          lastLoginAt: null,
        });
        await userRepo.save(created);
      }

      bootstrappedAdminEmail = normalizedEmail;
    }
  });

  const existing = await metadataRepo.findBy(baselineEntries.map((entry) => ({ key: entry.key })));

  return {
    seededKeys: existing.map((item) => item.key).sort(),
    bootstrappedAdminEmail,
  };
}

async function main(): Promise<void> {
  const env = parseEnv(process.env);
  const dataSource = new DataSource(
    buildDataSourceOptions({
      databaseUrl: env.DATABASE_URL,
      dbSsl: env.DB_SSL,
      dbPoolMax: env.DB_POOL_MAX,
      isDevelopment: env.NODE_ENV === 'development',
    }),
  );

  const seedOptions: SeedOptions =
    env.BOOTSTRAP_ADMIN_EMAIL && env.BOOTSTRAP_ADMIN_PASSWORD
      ? {
          bootstrapAdmin: {
            email: env.BOOTSTRAP_ADMIN_EMAIL,
            password: env.BOOTSTRAP_ADMIN_PASSWORD,
            displayName: env.BOOTSTRAP_ADMIN_DISPLAY_NAME,
          },
        }
      : {};

  await dataSource.initialize();
  try {
    const result = await runSeed(dataSource, seedOptions);
    process.stdout.write(
      `${JSON.stringify({
        event: 'seed.completed',
        seededKeys: result.seededKeys,
        bootstrappedAdminEmail: result.bootstrappedAdminEmail,
      })}\n`,
    );
  } finally {
    await dataSource.destroy();
  }
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] === currentFile) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown seed failure';
    process.stderr.write(`${JSON.stringify({ event: 'seed.failed', message })}\n`);
    process.exit(1);
  });
}
