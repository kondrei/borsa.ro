import type { z } from 'zod';
import { getApiBaseUrl } from '@/lib/config';
import { ApiProblemError, parseProblemDetails, parseRetryAfterHeader } from './errors';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiFetchOptions<TResponse> {
  method?: HttpMethod | undefined;
  query?: Record<string, string | number | boolean | undefined> | undefined;
  body?: unknown;
  headers?: Record<string, string> | undefined;
  requestId?: string | undefined;
  baseUrl?: string | undefined;
  timeoutMs?: number | undefined;
  cache?: RequestCache | undefined;
  next?: NextFetchRequestConfig | undefined;
  signal?: AbortSignal | undefined;
  schema?: z.ZodType<TResponse> | undefined;
}

export interface ApiFetchResult<TResponse> {
  data: TResponse;
  status: number;
  requestId: string;
  headers: Headers;
}

const DEFAULT_TIMEOUT_MS = 8000;

export function generateRequestId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const isRelative = normalizedBase.length === 0;
  const url = isRelative
    ? new URL(normalizedPath, 'http://borsa.invalid')
    : new URL(`${normalizedBase}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return isRelative ? `${url.pathname}${url.search}${url.hash}` : url.toString();
}

async function readResponsePayload(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (
    contentType.includes('application/json') ||
    contentType.includes('application/problem+json')
  ) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  try {
    const text = await response.text();
    return text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

export async function apiFetch<TResponse = unknown>(
  path: string,
  options: ApiFetchOptions<TResponse> = {},
): Promise<ApiFetchResult<TResponse>> {
  const method = options.method ?? 'GET';
  const requestId = options.requestId ?? generateRequestId();
  const baseUrl = options.baseUrl ?? getApiBaseUrl();
  const url = buildUrl(baseUrl, path, options.query);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  headers.set('x-request-id', requestId);

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    serializedBody = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = (): void => {
    controller.abort();
  };

  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const fetchInit: RequestInit = {
      method,
      headers,
      signal: controller.signal,
    };

    if (serializedBody !== undefined) {
      fetchInit.body = serializedBody;
    }
    if (options.cache !== undefined) {
      fetchInit.cache = options.cache;
    }
    if (options.next !== undefined) {
      fetchInit.next = options.next;
    }

    const response = await fetch(url, fetchInit);
    const responseRequestId = response.headers.get('x-request-id') ?? requestId;

    if (!response.ok) {
      const errorPayload = await readResponsePayload(response);
      const retryAfterSeconds = parseRetryAfterHeader(response.headers.get('retry-after'));
      throw parseProblemDetails(errorPayload, {
        status: response.status,
        statusText: response.statusText,
        instance: path,
        requestId: responseRequestId,
        retryAfterSeconds,
      });
    }

    if (response.status === 204) {
      return {
        data: undefined as TResponse,
        status: response.status,
        requestId: responseRequestId,
        headers: response.headers,
      };
    }

    const payload = await readResponsePayload(response);

    if (options.schema) {
      const parsed = options.schema.safeParse(payload);
      if (!parsed.success) {
        throw new ApiProblemError({
          type: 'https://borsa.ro/problems/invalid-response-contract',
          title: 'Invalid API Response',
          status: 502,
          detail: 'API response did not match the expected schema contract.',
          instance: path,
          requestId: responseRequestId,
          timestamp: new Date().toISOString(),
        });
      }
      return {
        data: parsed.data,
        status: response.status,
        requestId: responseRequestId,
        headers: response.headers,
      };
    }

    return {
      data: payload as TResponse,
      status: response.status,
      requestId: responseRequestId,
      headers: response.headers,
    };
  } finally {
    clearTimeout(timeoutHandle);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
