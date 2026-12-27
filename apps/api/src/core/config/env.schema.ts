import {
  MAIL_PROVIDER,
  MailProviderSchema,
  MEDIA_STORAGE_PROVIDER,
  MediaStorageProviderSchema,
  PAYMENT_PROVIDER,
  PaymentProviderSchema,
} from '@borsa/shared';
import { z } from 'zod';

const NodeEnvSchema = z.enum(['development', 'test', 'staging', 'production']);

const LogLevelSchema = z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']);

const BooleanStringSchema = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value): boolean => value === 'true');

const TrustProxySchema = z
  .union([z.enum(['true', 'false']), z.coerce.number().int().min(0).max(10)])
  .default('false')
  .transform((value): boolean | number => {
    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
    return value;
  });

const CorsOriginsSchema = z
  .string()
  .min(1, 'CORS_ORIGINS is required')
  .transform((raw, ctx): readonly string[] => {
    const origins = raw
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);

    if (origins.length === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'CORS_ORIGINS must contain at least one explicit origin',
      });
      return z.NEVER;
    }

    for (const origin of origins) {
      if (origin === '*') {
        ctx.addIssue({
          code: 'custom',
          message: 'CORS_ORIGINS must not contain wildcard "*"',
        });
        return z.NEVER;
      }

      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          ctx.addIssue({
            code: 'custom',
            message: `Invalid CORS origin protocol: ${origin}`,
          });
          return z.NEVER;
        }
      } catch {
        ctx.addIssue({
          code: 'custom',
          message: `Invalid CORS origin URL: ${origin}`,
        });
        return z.NEVER;
      }
    }

    return origins;
  });

const DatabaseUrlSchema = z
  .string()
  .min(1, 'DATABASE_URL is required')
  .refine(
    (value) => value.startsWith('postgres://') || value.startsWith('postgresql://'),
    'DATABASE_URL must start with postgres:// or postgresql://',
  );

export const EnvSchema = z.object({
  NODE_ENV: NodeEnvSchema.default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: DatabaseUrlSchema,
  DB_SSL: BooleanStringSchema,
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(20),
  CORS_ORIGINS: CorsOriginsSchema,
  TRUST_PROXY: TrustProxySchema,
  LOG_LEVEL: LogLevelSchema.default('info'),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(15000),
  THROTTLE_DEFAULT_TTL_MS: z.coerce.number().int().min(1000).default(60000),
  THROTTLE_DEFAULT_LIMIT: z.coerce.number().int().min(1).default(60),
  THROTTLE_PUBLIC_TTL_MS: z.coerce.number().int().min(1000).default(60000),
  THROTTLE_PUBLIC_LIMIT: z.coerce.number().int().min(1).default(30),
  THROTTLE_AUTH_TTL_MS: z.coerce.number().int().min(1000).default(60000),
  THROTTLE_AUTH_LIMIT: z.coerce.number().int().min(1).default(10),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ISSUER: z.string().min(1).max(120).default('borsa.ro'),
  JWT_AUDIENCE: z.string().min(1).max(120).default('borsa.ro-api'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().min(300).max(2592000).default(604800),
  AUTH_PUBLIC_BASE_URL: z.string().url().default('https://borsa.ro'),
  AUTH_PASSWORD_RESET_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(1800),
  AUTH_EMAIL_VERIFICATION_TTL_SECONDS: z.coerce.number().int().min(300).max(604800).default(86400),
  AUTH_ADMIN_INVITE_TTL_SECONDS: z.coerce.number().int().min(300).max(604800).default(259200),
  BOOTSTRAP_ADMIN_EMAIL: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value.toLowerCase() : undefined))
    .pipe(z.email().optional()),
  BOOTSTRAP_ADMIN_PASSWORD: z
    .string()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .pipe(z.string().min(10).max(128).optional()),
  BOOTSTRAP_ADMIN_DISPLAY_NAME: z.string().trim().min(2).max(80).default('Borșa.ro Admin'),
  MEDIA_STORAGE_PROVIDER: MediaStorageProviderSchema.default(MEDIA_STORAGE_PROVIDER.MOCK),
  MEDIA_S3_BUCKET: z.string().min(1).max(128).default('borsa-media-local'),
  MEDIA_S3_REGION: z.string().min(1).max(64).default('eu-central-1'),
  MEDIA_PUBLIC_BASE_URL: z.string().url().default('https://cdn.borsa.ro'),
  MEDIA_UPLOAD_BASE_URL: z.string().url().default('https://uploads.borsa.ro'),
  MEDIA_PRESIGN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(300),
  MEDIA_MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .min(1024)
    .max(50 * 1024 * 1024)
    .default(10 * 1024 * 1024),
  CONDITIONS_CACHE_TTL_SECONDS: z.coerce.number().int().min(30).max(86400).default(3600),
  CONDITIONS_SCHEDULER_ENABLED: BooleanStringSchema,
  CONDITIONS_WEATHER_API_URL: z.string().url().default('https://api.open-meteo.com/v1/forecast'),
  CONDITIONS_WEATHER_LATITUDE: z.coerce.number().min(-90).max(90).default(47.6553),
  CONDITIONS_WEATHER_LONGITUDE: z.coerce.number().min(-180).max(180).default(24.6633),
  CONDITIONS_SNOW_LATITUDE: z.coerce.number().min(-90).max(90).default(47.6431),
  CONDITIONS_SNOW_LONGITUDE: z.coerce.number().min(-180).max(180).default(24.8086),
  CONDITIONS_PRISLOP_LATITUDE: z.coerce.number().min(-90).max(90).default(47.6083),
  CONDITIONS_PRISLOP_LONGITUDE: z.coerce.number().min(-180).max(180).default(24.8539),
  CONDITIONS_WEATHER_TIMEOUT_MS: z.coerce.number().int().min(500).max(30000).default(5000),
  MAIL_PROVIDER: MailProviderSchema.default(MAIL_PROVIDER.MOCK),
  MAIL_FROM_ADDRESS: z.email().default('noreply@borsa.ro'),
  NEWSLETTER_PUBLIC_BASE_URL: z.string().url().default('https://borsa.ro'),
  NEWSLETTER_CONFIRM_TTL_SECONDS: z.coerce.number().int().min(300).max(604800).default(86400),
  COMMUNITY_MONTHLY_SMALL_AD_LIMIT: z.coerce.number().int().min(1).max(20).default(2),
  BILLING_ENABLED: BooleanStringSchema,
  BILLING_WEBHOOKS_ENABLED: BooleanStringSchema,
  BILLING_DEFAULT_PROVIDER: PaymentProviderSchema.default(PAYMENT_PROVIDER.STRIPE),
  BILLING_PUBLIC_BASE_URL: z.string().url().default('https://borsa.ro'),
  BILLING_STRIPE_WEBHOOK_SECRET: z.string().max(256).default(''),
  BILLING_NETOPIA_WEBHOOK_SECRET: z.string().max(256).default(''),
  BILLING_EUPLATESC_WEBHOOK_SECRET: z.string().max(256).default(''),
  BILLING_WEBHOOK_TOLERANCE_SECONDS: z.coerce.number().int().min(30).max(3600).default(300),
  BILLING_SUPPLIER_NAME: z.string().min(2).max(160).default('Borsa.ro Digital SRL'),
  BILLING_SUPPLIER_CUI: z.string().min(2).max(32).default('RO00000000'),
  BILLING_SUPPLIER_REG_COM: z.string().min(2).max(40).default('J24/000/2026'),
  BILLING_SUPPLIER_ADDRESS: z.string().min(4).max(240).default('Str. Libertatii nr. 1'),
  BILLING_SUPPLIER_CITY: z.string().min(2).max(100).default('Borsa'),
  BILLING_SUPPLIER_COUNTY: z.string().min(2).max(100).default('Maramures'),
  BILLING_SUPPLIER_IBAN: z.string().min(8).max(64).default('RO49AAAA1B31007593840000'),
  BILLING_SUPPLIER_BANK: z.string().min(2).max(120).default('Banca Transilvania'),
  BILLING_SUPPLIER_EMAIL: z.email().default('facturare@borsa.ro'),
});

export type AppEnv = z.infer<typeof EnvSchema>;
export type NodeEnv = z.infer<typeof NodeEnvSchema>;

export function parseEnv(rawEnv: Record<string, unknown>): AppEnv {
  const result = EnvSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'ENV'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return result.data;
}
