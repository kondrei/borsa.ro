import { z } from 'zod';

const HttpUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid HTTP(S) URL')
  .refine(
    (value) => value.startsWith('http://') || value.startsWith('https://'),
    'URL must start with http:// or https://',
  )
  .transform((value) => value.replace(/\/+$/, ''));

const BooleanFlagEnvSchema = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true');

const OptionalHttpUrlSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  HttpUrlSchema.optional(),
);

export const PublicEnvSchema = z.strictObject({
  NEXT_PUBLIC_API_URL: HttpUrlSchema,
  NEXT_PUBLIC_SITE_URL: HttpUrlSchema,
  NEXT_PUBLIC_BILLING_ENABLED: BooleanFlagEnvSchema,
});

export const ServerEnvSchema = PublicEnvSchema.extend({
  API_INTERNAL_URL: OptionalHttpUrlSchema,
});

export type PublicEnv = z.infer<typeof PublicEnvSchema>;
export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export interface RawPublicEnvInput {
  NEXT_PUBLIC_API_URL?: string | undefined;
  NEXT_PUBLIC_SITE_URL?: string | undefined;
  NEXT_PUBLIC_BILLING_ENABLED?: string | undefined;
}

export interface RawServerEnvInput extends RawPublicEnvInput {
  API_INTERNAL_URL?: string | undefined;
}

function formatZodIssues(issues: readonly z.core.$ZodIssue[]): string {
  return issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'env';
      return `${path}: ${issue.message}`;
    })
    .join('; ');
}

export function parsePublicEnv(input: RawPublicEnvInput): PublicEnv {
  const result = PublicEnvSchema.safeParse(input);
  if (!result.success) {
    throw new Error(
      `Invalid public environment configuration: ${formatZodIssues(result.error.issues)}`,
    );
  }
  return result.data;
}

export function parseServerEnv(input: RawServerEnvInput): ServerEnv {
  const result = ServerEnvSchema.safeParse(input);
  if (!result.success) {
    throw new Error(
      `Invalid server environment configuration: ${formatZodIssues(result.error.issues)}`,
    );
  }
  return result.data;
}

export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_BILLING_ENABLED: process.env.NEXT_PUBLIC_BILLING_ENABLED,
  });
}

export function getServerEnv(): ServerEnv {
  return parseServerEnv({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_BILLING_ENABLED: process.env.NEXT_PUBLIC_BILLING_ENABLED,
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
  });
}

export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    const serverEnv = getServerEnv();
    return serverEnv.API_INTERNAL_URL ?? serverEnv.NEXT_PUBLIC_API_URL;
  }
  return getPublicEnv().NEXT_PUBLIC_API_URL;
}
