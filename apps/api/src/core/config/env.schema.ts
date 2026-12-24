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
