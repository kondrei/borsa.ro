import { HealthQuerySchema, type HealthQuery } from '@borsa/shared';
import { z } from 'zod';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

const HealthIndicatorSchema = z
  .object({
    status: z.string(),
    responseTime: z.number().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export const HealthCheckResultSchema = z
  .object({
    status: z.enum(['ok', 'degraded', 'error', 'shutting_down']),
    info: z.record(z.string(), HealthIndicatorSchema).optional(),
    error: z.record(z.string(), HealthIndicatorSchema).optional(),
    details: z.record(z.string(), HealthIndicatorSchema).optional(),
  })
  .passthrough();

export type HealthCheckResult = z.infer<typeof HealthCheckResultSchema>;

export type HealthCheckState =
  | {
      state: 'ok';
      data: HealthCheckResult;
      requestId: string;
      checkedAt: string;
    }
  | {
      state: 'degraded';
      data: HealthCheckResult | null;
      detail: string;
      requestId: string;
      checkedAt: string;
    }
  | {
      state: 'offline';
      detail: string;
      requestId: string;
      checkedAt: string;
    };

export interface GetHealthOptions {
  baseUrl?: string | undefined;
  timeoutMs?: number | undefined;
  requestId?: string | undefined;
}

export async function getHealth(
  query: HealthQuery = {},
  options: GetHealthOptions = {},
): Promise<HealthCheckState> {
  const validatedQuery = HealthQuerySchema.parse(query);
  const requestId = options.requestId ?? generateRequestId();
  const checkedAt = new Date().toISOString();

  try {
    const result = await apiFetch<HealthCheckResult>('/api/v1/health', {
      method: 'GET',
      query: validatedQuery.verbose !== undefined ? { verbose: validatedQuery.verbose } : undefined,
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 2500,
      requestId,
      cache: 'no-store',
      schema: HealthCheckResultSchema,
    });

    if (result.data.status === 'ok') {
      return {
        state: 'ok',
        data: result.data,
        requestId: result.requestId,
        checkedAt,
      };
    }

    return {
      state: 'degraded',
      data: result.data,
      detail: `API reported status "${result.data.status}"`,
      requestId: result.requestId,
      checkedAt,
    };
  } catch (error: unknown) {
    if (error instanceof ApiProblemError) {
      return {
        state: 'degraded',
        data: null,
        detail: error.detail,
        requestId: error.requestId,
        checkedAt,
      };
    }

    const detail = error instanceof Error ? error.message : 'Unable to reach API health endpoint';
    return {
      state: 'offline',
      detail,
      requestId,
      checkedAt,
    };
  }
}
