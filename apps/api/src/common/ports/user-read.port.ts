import type { UserRole, UserStatus } from '@borsa/shared';
import type { Request } from 'express';

export const USER_READ_PORT = Symbol('USER_READ_PORT');
export const ACCESS_TOKEN_VERIFIER = Symbol('ACCESS_TOKEN_VERIFIER');

export interface AuthenticatedUser {
  readonly id: number;
  readonly email: string;
  readonly role: UserRole;
  readonly sessionId: number;
}

export interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

export interface AccessTokenVerifier {
  verifyAccessToken(token: string): Promise<AuthenticatedUser>;
}

export interface UserSummary {
  readonly id: number;
  readonly email: string;
  readonly displayName: string;
  readonly role: UserRole;
  readonly status: UserStatus;
  readonly emailVerifiedAt: Date | null;
}

export interface UserReadPort {
  findById(userId: number): Promise<UserSummary | null>;
  findByEmail(email: string): Promise<UserSummary | null>;
  existsById(userId: number): Promise<boolean>;
}
