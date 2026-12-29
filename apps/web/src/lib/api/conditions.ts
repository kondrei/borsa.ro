import {
  ConditionKindParamSchema,
  ConditionOverviewResponseSchema,
  ConditionSnapshotResponseSchema,
  type ConditionKind,
  type ConditionOverviewResponse,
  type ConditionSnapshotResponse,
} from '@borsa/shared';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

export const CONDITIONS_REVALIDATE_SECONDS = 60;

export interface FetchConditionsOptions {
  baseUrl?: string | undefined;
  timeoutMs?: number | undefined;
  requestId?: string | undefined;
  noStore?: boolean | undefined;
}

export type ConditionsFetchResult =
  | {
      ok: true;
      data: ConditionOverviewResponse;
      requestId: string;
    }
  | {
      ok: false;
      error: ApiProblemError | null;
      detail: string;
      requestId: string;
    };

export async function getConditionsOverview(
  options: FetchConditionsOptions = {},
): Promise<ConditionsFetchResult> {
  const requestId = options.requestId ?? generateRequestId();

  try {
    const result = await apiFetch<ConditionOverviewResponse>('/api/v1/conditions', {
      method: 'GET',
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 5000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: CONDITIONS_REVALIDATE_SECONDS, tags: ['conditions'] },
      schema: ConditionOverviewResponseSchema,
    });

    return {
      ok: true,
      data: result.data,
      requestId: result.requestId,
    };
  } catch (error: unknown) {
    if (error instanceof ApiProblemError) {
      return {
        ok: false,
        error,
        detail: error.detail,
        requestId: error.requestId,
      };
    }

    const detail = error instanceof Error ? error.message : 'Unable to fetch live conditions';
    return {
      ok: false,
      error: null,
      detail,
      requestId,
    };
  }
}

export async function getConditionByKind(
  kind: ConditionKind,
  options: FetchConditionsOptions = {},
): Promise<ConditionSnapshotResponse | null> {
  const validated = ConditionKindParamSchema.parse({ kind });
  const requestId = options.requestId ?? generateRequestId();

  try {
    const result = await apiFetch<ConditionSnapshotResponse>(
      `/api/v1/conditions/${validated.kind}`,
      {
        method: 'GET',
        baseUrl: options.baseUrl,
        timeoutMs: options.timeoutMs ?? 5000,
        requestId,
        cache: options.noStore ? 'no-store' : undefined,
        next: options.noStore
          ? undefined
          : {
              revalidate: CONDITIONS_REVALIDATE_SECONDS,
              tags: ['conditions', `condition:${validated.kind}`],
            },
        schema: ConditionSnapshotResponseSchema,
      },
    );

    return result.data;
  } catch {
    return null;
  }
}
