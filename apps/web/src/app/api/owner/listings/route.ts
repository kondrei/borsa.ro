import {
  AuthUserResponseSchema,
  BUSINESS_CLAIM_STATUS,
  BusinessListingResponseSchema,
  DirectoryLocaleQuerySchema,
  USER_ROLE,
  type AuthResponse,
  type AuthUserResponse,
  type BusinessListingResponse,
  type PaginatedResult,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { apiFetch, ApiProblemError, PaginatedBusinessClaimsResponseSchema } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  canAccessOwnerDashboard,
  createProblemResponse,
  extractRequestId,
  performBackendRefresh,
  problemFromError,
  readAuthCookiesFromRequest,
  setAuthCookies,
} from '@/lib/auth';

const INSTANCE = '/api/owner/listings';

const PaginatedBusinessesResponseSchema = z.strictObject({
  items: z.array(BusinessListingResponseSchema),
  meta: z.strictObject({
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0),
    hasNextPage: z.boolean(),
    hasPreviousPage: z.boolean(),
  }),
});

async function fetchOwnedListingsForToken(
  request: NextRequest,
  accessToken: string,
  locale: string,
  requestId: string,
): Promise<readonly BusinessListingResponse[] | NextResponse> {
  const headers = buildBackendForwardHeaders(request, accessToken);

  const meResult = await apiFetch<AuthUserResponse>('/api/v1/users/me', {
    method: 'GET',
    headers,
    requestId,
    cache: 'no-store',
    schema: AuthUserResponseSchema,
  });

  const user = meResult.data;
  if (!canAccessOwnerDashboard(user.role)) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Business owner or administrator role is required.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const [claimsResult, publishedResult] = await Promise.all([
    apiFetch('/api/v1/business-claims/mine', {
      method: 'GET',
      query: { page: 1, limit: 50 },
      headers,
      requestId,
      cache: 'no-store',
      schema: PaginatedBusinessClaimsResponseSchema,
    }),
    apiFetch<PaginatedResult<BusinessListingResponse>>('/api/v1/businesses', {
      method: 'GET',
      query: { page: 1, limit: 50, locale },
      headers,
      requestId,
      cache: 'no-store',
      schema: PaginatedBusinessesResponseSchema,
    }),
  ]);

  const byId = new Map<number, BusinessListingResponse>();

  for (const item of publishedResult.data.items) {
    if (user.role === USER_ROLE.ADMIN || item.ownerId === user.id) {
      byId.set(item.id, item);
    }
  }

  const approvedClaimListingIds = claimsResult.data.items
    .filter((claim) => claim.status === BUSINESS_CLAIM_STATUS.APPROVED)
    .map((claim) => claim.businessListingId)
    .filter((id) => !byId.has(id));

  if (approvedClaimListingIds.length > 0) {
    const detailedResults = await Promise.allSettled(
      approvedClaimListingIds.map((listingId) =>
        apiFetch<BusinessListingResponse>(`/api/v1/businesses/${listingId}`, {
          method: 'GET',
          query: { locale },
          headers,
          requestId,
          cache: 'no-store',
          schema: BusinessListingResponseSchema,
        }),
      ),
    );

    for (const settled of detailedResults) {
      if (settled.status === 'fulfilled') {
        byId.set(settled.value.data.id, settled.value.data);
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedLocale = DirectoryLocaleQuerySchema.safeParse({
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
  });

  if (!parsedLocale.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid locale parameter.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const { accessToken, refreshToken } = readAuthCookiesFromRequest(request);
  if (!accessToken && !refreshToken) {
    return createProblemResponse(
      {
        type: 'https://borsa.ro/problems/unauthenticated',
        title: 'Unauthorized',
        status: 401,
        detail: 'Authentication is required.',
        instance: INSTANCE,
        requestId,
        timestamp: new Date().toISOString(),
      },
      { authAction: 'session_expired' },
    );
  }

  let rotatedAuth: AuthResponse | null = null;

  if (accessToken) {
    try {
      const outcome = await fetchOwnedListingsForToken(
        request,
        accessToken,
        parsedLocale.data.locale,
        requestId,
      );
      if (outcome instanceof NextResponse) {
        return outcome;
      }
      return NextResponse.json(
        { items: outcome },
        { status: 200, headers: { 'Cache-Control': 'no-store', 'x-request-id': requestId } },
      );
    } catch (error: unknown) {
      const isUnauthorized = error instanceof ApiProblemError && error.status === 401;
      if (!isUnauthorized || !refreshToken) {
        return problemFromError(error, INSTANCE, requestId);
      }
    }
  }

  if (!refreshToken) {
    return createProblemResponse(
      {
        type: 'https://borsa.ro/problems/unauthenticated',
        title: 'Unauthorized',
        status: 401,
        detail: 'Session expired. Please sign in again.',
        instance: INSTANCE,
        requestId,
        timestamp: new Date().toISOString(),
      },
      { clearCookies: true, authAction: 'session_expired' },
    );
  }

  try {
    rotatedAuth = await performBackendRefresh(request, refreshToken, requestId);
  } catch (refreshError: unknown) {
    const status = refreshError instanceof ApiProblemError ? refreshError.status : 503;
    return problemFromError(refreshError, INSTANCE, requestId, {
      clearCookies: status === 401 || status === 403,
      authAction:
        status === 403 ? 'account_suspended' : status === 401 ? 'session_revoked' : undefined,
    });
  }

  try {
    const outcome = await fetchOwnedListingsForToken(
      request,
      rotatedAuth.tokens.accessToken,
      parsedLocale.data.locale,
      requestId,
    );
    if (outcome instanceof NextResponse) {
      setAuthCookies(outcome, rotatedAuth.tokens);
      return outcome;
    }
    const response = NextResponse.json(
      { items: outcome },
      { status: 200, headers: { 'Cache-Control': 'no-store', 'x-request-id': requestId } },
    );
    setAuthCookies(response, rotatedAuth.tokens);
    return response;
  } catch (error: unknown) {
    const response = problemFromError(error, INSTANCE, requestId);
    setAuthCookies(response, rotatedAuth.tokens);
    return response;
  }
}
