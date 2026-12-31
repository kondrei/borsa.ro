import {
  CommunityPostDetailResponseSchema,
  CreateCommunityPostRequestSchema,
  type CommunityPostDetailResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/community/posts';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateCommunityPostRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<CommunityPostDetailResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/community/posts',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: CommunityPostDetailResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
