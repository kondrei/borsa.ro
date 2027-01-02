import {
  ArticleResponseSchema,
  CreateArticleRequestSchema,
  ManageListArticlesQuerySchema,
  type ArticleResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedManageArticlesResponseSchema } from '@/lib/api';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

const INSTANCE = '/api/manage/articles';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ManageListArticlesQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
    categorySlug: request.nextUrl.searchParams.get('categorySlug') ?? undefined,
    tagSlug: request.nextUrl.searchParams.get('tagSlug') ?? undefined,
    search: request.nextUrl.searchParams.get('search') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid article management list query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<ArticleResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/articles/manage',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      locale: parsedQuery.data.locale,
      status: parsedQuery.data.status,
      categorySlug: parsedQuery.data.categorySlug,
      tagSlug: parsedQuery.data.tagSlug,
      search: parsedQuery.data.search,
    },
    schema: PaginatedManageArticlesResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateArticleRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<ArticleResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/articles',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: ArticleResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('articles');
  }
  return response;
}
