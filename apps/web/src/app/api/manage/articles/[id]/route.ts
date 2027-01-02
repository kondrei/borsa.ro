import {
  ArticleLocaleQuerySchema,
  ArticleResponseSchema,
  IdParamSchema,
  UpdateArticleRequestSchema,
  type ArticleResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  DeleteContentResourceResponseSchema,
  type DeleteContentResourceResponse,
} from '@/lib/api/manage';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

export interface ManageArticleByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: ManageArticleByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/articles/${rawId}`;
  const requestId = extractRequestId(request);

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Article identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedLocale = ArticleLocaleQuerySchema.safeParse({
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
  });
  if (!parsedLocale.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid locale parameter.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<ArticleResponse>(request, {
    method: 'GET',
    backendPath: `/api/v1/articles/${parsedParam.data.id}`,
    instance,
    query: { locale: parsedLocale.data.locale },
    schema: ArticleResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function PATCH(
  request: NextRequest,
  context: ManageArticleByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/articles/${rawId}`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Article identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    UpdateArticleRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<ArticleResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/articles/${parsedParam.data.id}`,
    instance,
    body: parsedBody.data,
    schema: ArticleResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('articles');
  }
  return response;
}

export async function DELETE(
  request: NextRequest,
  context: ManageArticleByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/articles/${rawId}`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Article identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const response = await executeAuthenticatedBffCall<DeleteContentResourceResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/articles/${parsedParam.data.id}`,
    instance,
    schema: DeleteContentResourceResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('articles');
  }
  return response;
}
