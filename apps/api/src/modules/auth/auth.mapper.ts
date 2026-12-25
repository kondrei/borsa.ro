import type { AuthSessionResponse, AuthUserResponse } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import type { UserSummary } from '../../common/ports/user-read.port.js';
import type { UserSessionEntity } from './entities/user-session.entity.js';
import type { UserEntity } from './entities/user.entity.js';

@Injectable()
export class AuthMapper {
  public toUserResponse(entity: UserEntity): AuthUserResponse {
    return {
      id: entity.id,
      email: entity.email,
      displayName: entity.displayName,
      role: entity.role,
      status: entity.status,
      emailVerifiedAt: entity.emailVerifiedAt ? entity.emailVerifiedAt.toISOString() : null,
      lastLoginAt: entity.lastLoginAt ? entity.lastLoginAt.toISOString() : null,
      createdAt: entity.createdAt.toISOString(),
    };
  }

  public toUserSummary(entity: UserEntity): UserSummary {
    return {
      id: entity.id,
      email: entity.email,
      displayName: entity.displayName,
      role: entity.role,
      status: entity.status,
      emailVerifiedAt: entity.emailVerifiedAt,
    };
  }

  public toSessionResponse(
    entity: UserSessionEntity,
    currentSessionId: string,
  ): AuthSessionResponse {
    return {
      id: entity.id,
      familyId: entity.familyId,
      ipAddress: entity.ipAddress,
      userAgent: entity.userAgent,
      createdAt: entity.createdAt.toISOString(),
      lastUsedAt: entity.lastUsedAt ? entity.lastUsedAt.toISOString() : null,
      expiresAt: entity.expiresAt.toISOString(),
      isCurrent: entity.id === currentSessionId,
    };
  }
}
