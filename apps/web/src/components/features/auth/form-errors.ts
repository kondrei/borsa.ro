import type { z } from 'zod';
import { ApiProblemError } from '@/lib/api';

export type FieldErrorMap = Record<string, string>;

export function zodIssuesToFieldErrors(issues: readonly z.core.$ZodIssue[]): FieldErrorMap {
  const map: FieldErrorMap = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !(field in map)) {
      map[field] = issue.message;
    }
  }
  return map;
}

export function problemToFieldErrors(error: ApiProblemError): FieldErrorMap {
  const map: FieldErrorMap = {};
  if (!error.errors) {
    return map;
  }
  for (const item of error.errors) {
    if (item.field && !(item.field in map)) {
      map[item.field] = item.message;
    }
  }
  return map;
}

export function normalizeUnknownError(error: unknown, fallbackMessage: string): ApiProblemError {
  if (error instanceof ApiProblemError) {
    return error;
  }
  return new ApiProblemError({
    type: 'about:blank',
    title: 'Request Failed',
    status: 500,
    detail: fallbackMessage,
    instance: 'client',
    requestId: '',
    timestamp: new Date().toISOString(),
  });
}
