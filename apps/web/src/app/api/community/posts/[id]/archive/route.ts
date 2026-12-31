import {
  CommunityPostDetailResponseSchema,
  IdParamSchema,
  type CommunityPostDetailResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
} from '@/lib/auth';

export interface ArchiveCommunityPostRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  request: NextRequest,
  context: ArchiveCommunityPostRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/community/posts/${rawId}/archive`;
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
      detail: 'Community post identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<CommunityPostDetailResponse>(request, {
    method: 'POST',
    backendPath: `/api/v1/community/posts/${parsedParam.data.id}/archive`,
    instance,
    schema: CommunityPostDetailResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
