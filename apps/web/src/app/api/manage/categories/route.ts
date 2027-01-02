import {
  CategoryListResponseSchema,
  CategoryResponseSchema,
  CreateCategoryRequestSchema,
  type CategoryListResponse,
  type CategoryResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

const INSTANCE = '/api/manage/categories';

export async function GET(request: NextRequest): Promise<NextResponse> {
  return executeAuthenticatedBffCall<CategoryListResponse>(request, {
    method: 'GET',
    backendPath: '/api/v1/categories',
    instance: INSTANCE,
    schema: CategoryListResponseSchema,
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
    CreateCategoryRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<CategoryResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/categories',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: CategoryResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('taxonomies');
  }
  return response;
}
