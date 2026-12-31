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

export const DEFAULT_CANONICAL_SITE_URL = 'https://borsa.ro';

export interface ResolveSiteOriginOptions {
  readonly siteUrl?: string | undefined;
  readonly nodeEnv?: string | undefined;
  readonly allowLocalhostInProduction?: boolean | undefined;
}

function isLoopbackHost(urlString: string): boolean {
  try {
    const { hostname } = new URL(urlString);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '[::1]' ||
      hostname === '::1'
    );
  } catch {
    return false;
  }
}

/**
 * Single validated site-origin resolver used by metadata, robots.ts, sitemap.ts, and JSON-LD.
 * Fails fast in production if NEXT_PUBLIC_SITE_URL is missing, invalid, or points to localhost
 * (unless explicitly opted in via ALLOW_LOCALHOST_SITE_URL=true for local production previews).
 */
export function resolveSiteOrigin(options: ResolveSiteOriginOptions = {}): string {
  const rawSiteUrl = options.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL;
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const allowLocalhost =
    options.allowLocalhostInProduction ?? process.env.ALLOW_LOCALHOST_SITE_URL === 'true';
  const isProduction = nodeEnv === 'production';

  const parsed = HttpUrlSchema.safeParse(rawSiteUrl);
  if (!parsed.success) {
    if (isProduction) {
      throw new Error(
        `Invalid production NEXT_PUBLIC_SITE_URL configuration: ${formatZodIssues(parsed.error.issues)}`,
      );
    }
    return DEFAULT_CANONICAL_SITE_URL;
  }

  if (isProduction && !allowLocalhost && isLoopbackHost(parsed.data)) {
    throw new Error(
      `Invalid production NEXT_PUBLIC_SITE_URL "${parsed.data}": loopback/localhost URLs are forbidden in production. Configure a public origin (e.g. https://borsa.ro) or set ALLOW_LOCALHOST_SITE_URL=true for local preview.`,
    );
  }

  return parsed.data;
}

export function getSiteOrigin(): string {
  return resolveSiteOrigin();
}

export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    const serverEnv = getServerEnv();
    return serverEnv.API_INTERNAL_URL ?? serverEnv.NEXT_PUBLIC_API_URL;
  }
  return getPublicEnv().NEXT_PUBLIC_API_URL;
}

export function isBillingEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BILLING_ENABLED === 'true';
}
