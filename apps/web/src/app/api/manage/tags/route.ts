import {
  CreateTagRequestSchema,
  TagListResponseSchema,
  TagResponseSchema,
  type TagListResponse,
  type TagResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

const INSTANCE = '/api/manage/tags';

export async function GET(request: NextRequest): Promise<NextResponse> {
  return executeAuthenticatedBffCall<TagListResponse>(request, {
    method: 'GET',
    backendPath: '/api/v1/tags',
    instance: INSTANCE,
    schema: TagListResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(request, CreateTagRequestSchema, INSTANCE, requestId);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<TagResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/tags',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: TagResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('taxonomies');
  }
  return response;
}
