import type { PaginatedResult, PaginationMeta, PaginationQuery } from '@borsa/shared';

export type { PaginatedResult, PaginationMeta, PaginationQuery };

export function createPaginatedResult<T>(
  items: readonly T[],
  totalItems: number,
  query: PaginationQuery,
): PaginatedResult<T> {
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
}
