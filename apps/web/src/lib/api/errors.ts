import {
  ProblemDetailsSchema,
  type ProblemDetails,
  type ProblemDetailsErrorItem,
} from '@borsa/shared';

export interface ApiProblemFallback {
  status: number;
  statusText: string;
  instance: string;
  requestId: string;
  retryAfterSeconds?: number | undefined;
}

export class ApiProblemError extends Error {
  public readonly type: string;
  public readonly title: string;
  public readonly status: number;
  public readonly detail: string;
  public readonly instance: string;
  public readonly requestId: string;
  public readonly timestamp: string;
  public readonly errors: readonly ProblemDetailsErrorItem[] | undefined;
  public readonly retryAfterSeconds: number | undefined;

  public constructor(problem: ProblemDetails, retryAfterSeconds?: number) {
    super(problem.detail);
    this.name = 'ApiProblemError';
    this.type = problem.type;
    this.title = problem.title;
    this.status = problem.status;
    this.detail = problem.detail;
    this.instance = problem.instance;
    this.requestId = problem.requestId;
    this.timestamp = problem.timestamp;
    this.errors = problem.errors;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  public isRateLimited(): boolean {
    return this.status === 429;
  }
}

export function parseRetryAfterHeader(headerValue: string | null): number | undefined {
  if (!headerValue) {
    return undefined;
  }
  const trimmed = headerValue.trim();
  if (/^\d+$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    const diffSeconds = Math.ceil((dateMs - Date.now()) / 1000);
    return diffSeconds > 0 ? diffSeconds : 0;
  }
  return undefined;
}

export function parseProblemDetails(
  payload: unknown,
  fallback: ApiProblemFallback,
): ApiProblemError {
  const parsed = ProblemDetailsSchema.safeParse(payload);
  if (parsed.success) {
    return new ApiProblemError(parsed.data, fallback.retryAfterSeconds);
  }

  const normalizedStatus =
    Number.isInteger(fallback.status) && fallback.status >= 100 && fallback.status <= 599
      ? fallback.status
      : 500;
  const fallbackTitle = fallback.statusText.trim() || 'Request Failed';

  return new ApiProblemError(
    {
      type: 'about:blank',
      title: fallbackTitle,
      status: normalizedStatus,
      detail: `Request failed with status ${normalizedStatus}`,
      instance: fallback.instance,
      requestId: fallback.requestId,
      timestamp: new Date().toISOString(),
    },
    fallback.retryAfterSeconds,
  );
}
