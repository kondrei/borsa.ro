import {
  CommunityPostDetailResponseSchema,
  IdParamSchema,
  type CommunityPostDetailResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

export interface MyCommunityPostRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: MyCommunityPostRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/community/posts/mine/${rawId}`;
  const requestId = extractRequestId(request);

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
    method: 'GET',
    backendPath: `/api/v1/community/posts/mine/${parsedParam.data.id}`,
    instance,
    schema: CommunityPostDetailResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
