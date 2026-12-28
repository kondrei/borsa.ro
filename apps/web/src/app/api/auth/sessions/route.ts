import { AuthSessionListResponseSchema, type AuthSessionListResponse } from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { executeAuthenticatedBffCall } from '@/lib/auth';

const INSTANCE = '/api/auth/sessions';

export async function GET(request: NextRequest): Promise<NextResponse> {
  return executeAuthenticatedBffCall<AuthSessionListResponse>(request, {
    method: 'GET',
    backendPath: '/api/v1/auth/sessions',
    instance: INSTANCE,
    schema: AuthSessionListResponseSchema,
  });
}
