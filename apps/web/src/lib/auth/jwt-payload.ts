import { EntityIdParamSchema, EntityIdSchema, UserRoleSchema, type UserRole } from '@borsa/shared';

export interface AccessTokenClaims {
  readonly userId: number;
  readonly email: string;
  readonly role: UserRole;
  readonly sessionId: number;
  readonly exp: number | undefined;
}

function decodeBase64UrlToUtf8(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = `${normalized}${'='.repeat(padLength)}`;
    const binary = globalThis.atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Decodes JWT payload claims for fast routing hints (Edge middleware).
 * Does NOT verify cryptographic signatures; all privileged operations MUST
 * verify against the backend API via `requireAuth()` / `requireRoles()`.
 */
export function parseAccessTokenClaims(token: string): AccessTokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const payloadSegment = parts[1];
  if (!payloadSegment) {
    return null;
  }

  const decoded = decodeBase64UrlToUtf8(payloadSegment);
  if (!decoded) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  if (record['typ'] !== 'access') {
    return null;
  }

  const subResult = EntityIdParamSchema.safeParse(record['sub']);
  const roleResult = UserRoleSchema.safeParse(record['role']);
  const sessionIdResult = EntityIdSchema.safeParse(record['sid']);
  const email = record['email'];
  const rawExp = record['exp'];

  if (
    !subResult.success ||
    !roleResult.success ||
    !sessionIdResult.success ||
    typeof email !== 'string' ||
    email.length === 0
  ) {
    return null;
  }

  const exp = typeof rawExp === 'number' && Number.isFinite(rawExp) ? rawExp : undefined;

  return {
    userId: subResult.data,
    email,
    role: roleResult.data,
    sessionId: sessionIdResult.data,
    exp,
  };
}

export function isAccessTokenExpired(
  claims: AccessTokenClaims,
  nowMs: number = Date.now(),
  skewSeconds = 10,
): boolean {
  if (claims.exp === undefined) {
    return false;
  }
  const nowSeconds = Math.floor(nowMs / 1000);
  return claims.exp <= nowSeconds + skewSeconds;
}
