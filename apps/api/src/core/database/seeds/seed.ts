import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { USER_ROLES } from '@borsa/shared';
import { DataSource } from 'typeorm';
import { parseEnv } from '../../config/env.schema.js';
import { buildDataSourceOptions } from '../data-source.options.js';
import { SystemMetadataEntity } from './system-metadata.entity.js';

export interface SeedResult {
  readonly seededKeys: readonly string[];
}

export async function runSeed(dataSource: DataSource): Promise<SeedResult> {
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
  });

  const existing = await metadataRepo.findBy(
    baselineEntries.map((entry) => ({ key: entry.key })),
  );

  return {
    seededKeys: existing.map((item) => item.key).sort(),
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

  await dataSource.initialize();
  try {
    const result = await runSeed(dataSource);
    process.stdout.write(
      `${JSON.stringify({ event: 'seed.completed', seededKeys: result.seededKeys })}\n`,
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
