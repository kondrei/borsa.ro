import 'dotenv/config';
import { DataSource } from 'typeorm';
import { parseEnv } from '../config/env.schema.js';
import { buildDataSourceOptions } from './data-source.options.js';

function createCliDataSource(): DataSource {
  const env = parseEnv(process.env);
  return new DataSource(
    buildDataSourceOptions({
      databaseUrl: env.DATABASE_URL,
      dbSsl: env.DB_SSL,
      dbPoolMax: env.DB_POOL_MAX,
      isDevelopment: env.NODE_ENV === 'development',
    }),
  );
}

const AppDataSource = createCliDataSource();

export default AppDataSource;
