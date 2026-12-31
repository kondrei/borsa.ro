import {
  PlanResponseSchema,
  SubscriptionResponseSchema,
  type PaginatedResult,
  type PlanResponse,
  type SubscriptionResponse,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch } from './client';

function resolveBffOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
}

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const PaginatedPlansResponseSchema = z.strictObject({
  items: z.array(PlanResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedSubscriptionsResponseSchema = z.strictObject({
  items: z.array(SubscriptionResponseSchema),
  meta: PaginationMetaSchema,
});

export async function fetchBillingPlans(): Promise<PaginatedResult<PlanResponse>> {
  const result = await apiFetch<PaginatedResult<PlanResponse>>('/api/billing/plans', {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    schema: PaginatedPlansResponseSchema,
  });
  return result.data;
}

export async function fetchMyBillingSubscriptions(): Promise<
  PaginatedResult<SubscriptionResponse>
> {
  const result = await apiFetch<PaginatedResult<SubscriptionResponse>>(
    '/api/billing/subscriptions/me',
    {
      method: 'GET',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      schema: PaginatedSubscriptionsResponseSchema,
    },
  );
  return result.data;
}
