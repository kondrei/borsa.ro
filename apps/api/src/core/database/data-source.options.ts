import type { DataSourceOptions } from 'typeorm';
import { OAuthAccountEntity } from '../../modules/auth/entities/oauth-account.entity.js';
import { UserSessionEntity } from '../../modules/auth/entities/user-session.entity.js';
import { UserEntity } from '../../modules/auth/entities/user.entity.js';
import { BaselineSystemMetadata1700000000000 } from './migrations/1700000000000-baseline-system-metadata.js';
import { CreateAuthTables1700000001000 } from './migrations/1700000001000-create-auth-tables.js';
import { SystemMetadataEntity } from './seeds/system-metadata.entity.js';

export const DATABASE_ENTITIES = [
  SystemMetadataEntity,
  UserEntity,
  UserSessionEntity,
  OAuthAccountEntity,
] as const;
export const DATABASE_MIGRATIONS = [
  BaselineSystemMetadata1700000000000,
  CreateAuthTables1700000001000,
] as const;

export function buildDataSourceOptions(env: {
  readonly databaseUrl: string;
  readonly dbSsl: boolean;
  readonly dbPoolMax: number;
  readonly isDevelopment: boolean;
}): DataSourceOptions {
  return {
    type: 'postgres',
    url: env.databaseUrl,
    ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
    synchronize: false,
    migrationsRun: false,
    logging: env.isDevelopment ? ['error', 'warn'] : ['error'],
    extra: {
      max: env.dbPoolMax,
    },
    entities: [...DATABASE_ENTITIES],
    migrations: [...DATABASE_MIGRATIONS],
  };
}
