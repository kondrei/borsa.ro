import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import type { DataSource, EntityManager } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { DOMAIN_EVENT } from '../../src/common/events/domain-events.js';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnv } from '../../src/core/config/env.schema.js';
import { AuthMapper } from '../../src/modules/auth/auth.mapper.js';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import type { UserSessionEntity } from '../../src/modules/auth/entities/user-session.entity.js';
import type { UserEntity } from '../../src/modules/auth/entities/user.entity.js';
import { FacebookOAuthStrategy } from '../../src/modules/auth/oauth/facebook-oauth.strategy.js';
import { GoogleOAuthStrategy } from '../../src/modules/auth/oauth/google-oauth.strategy.js';
import { OAuthStrategyRegistry } from '../../src/modules/auth/oauth/oauth-strategy.registry.js';
import { PasswordService } from '../../src/modules/auth/password.service.js';
import type { OAuthAccountRepository } from '../../src/modules/auth/repositories/oauth-account.repository.js';
import type { UserSessionRepository } from '../../src/modules/auth/repositories/user-session.repository.js';
import type { UserRepository } from '../../src/modules/auth/repositories/user.repository.js';
import { TokenService } from '../../src/modules/auth/token.service.js';

function createConfigService(): AppConfigService {
  const env = parseEnv({
    DATABASE_URL: 'postgresql://borsa:secret@localhost:5432/borsa_test',
    CORS_ORIGINS: 'http://localhost:3000',
    JWT_ACCESS_SECRET: 'unit-test-access-secret-minimum-32-characters',
    JWT_REFRESH_SECRET: 'unit-test-refresh-secret-minimum-32-characters',
  });
  return new AppConfigService(env);
}

function makeUser(overrides: Partial<UserEntity> = {}): UserEntity {
  const now = new Date('2026-12-25T10:00:00.000Z');
  return {
    id: 1,
    email: 'member@borsa.ro',
    passwordHash: '$argon2id$hash',
    displayName: 'Borsa Member',
    role: 'member',
    status: 'active',
    emailVerifiedAt: null,
    lastLoginAt: null,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

describe('AuthService (unit)', () => {
  it('rotates an active refresh token and marks the old session as rotated', async () => {
    const tokenService = new TokenService(createConfigService());
    const rawRefreshToken = tokenService.generateRefreshToken();
    const tokenHash = tokenService.hashRefreshToken(rawRefreshToken);
    const user = makeUser();

    const existingSession: UserSessionEntity = {
      id: 2,
      userId: user.id,
      familyId: '33333333-3333-4333-8333-333333333333',
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      revokedReason: null,
      replacedBySessionId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest',
      lastUsedAt: null,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      user,
    };

    const sessionRepo = {
      findByTokenHash: vi.fn().mockResolvedValue(existingSession),
      createAndSave: vi.fn().mockResolvedValue({
        ...existingSession,
        id: 4,
      }),
      markRotated: vi.fn().mockResolvedValue(true),
      revokeFamily: vi.fn().mockResolvedValue(1),
      revokeById: vi.fn().mockResolvedValue(1),
    } as unknown as UserSessionRepository;

    const dataSource = {
      transaction: vi.fn(async <T>(cb: (manager: EntityManager) => Promise<T>) =>
        cb({} as EntityManager),
      ),
    } as unknown as DataSource;

    const eventEmitter = {
      emitAsync: vi.fn().mockResolvedValue([]),
    } as unknown as EventEmitter2;

    const service = new AuthService(
      dataSource,
      {} as UserRepository,
      sessionRepo,
      {} as OAuthAccountRepository,
      new PasswordService(),
      tokenService,
      new AuthMapper(),
      new OAuthStrategyRegistry([new GoogleOAuthStrategy(), new FacebookOAuthStrategy()]),
      eventEmitter,
    );

    const result = await service.refresh(
      { refreshToken: rawRefreshToken },
      { ipAddress: '127.0.0.1', userAgent: 'Vitest' },
    );

    expect(result.user.id).toBe(user.id);
    expect(result.tokens.refreshToken).not.toBe(rawRefreshToken);
    expect(sessionRepo.markRotated).toHaveBeenCalledWith(
      existingSession.id,
      4,
      expect.any(Date),
      expect.anything(),
    );
    expect(sessionRepo.revokeFamily).not.toHaveBeenCalled();
  });

  it('detects refresh token reuse, revokes the entire session family, and throws 401', async () => {
    const tokenService = new TokenService(createConfigService());
    const rawRefreshToken = tokenService.generateRefreshToken();
    const tokenHash = tokenService.hashRefreshToken(rawRefreshToken);
    const user = makeUser();

    const alreadyRotatedSession: UserSessionEntity = {
      id: 2,
      userId: user.id,
      familyId: '33333333-3333-4333-8333-333333333333',
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(Date.now() - 10_000),
      revokedReason: 'rotated',
      replacedBySessionId: 4,
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest',
      lastUsedAt: new Date(Date.now() - 10_000),
      version: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      user,
    };

    const sessionRepo = {
      findByTokenHash: vi.fn().mockResolvedValue(alreadyRotatedSession),
      revokeFamily: vi.fn().mockResolvedValue(2),
    } as unknown as UserSessionRepository;

    const dataSource = {
      transaction: vi.fn(async <T>(cb: (manager: EntityManager) => Promise<T>) =>
        cb({} as EntityManager),
      ),
    } as unknown as DataSource;

    const eventEmitter = {
      emitAsync: vi.fn().mockResolvedValue([]),
    } as unknown as EventEmitter2;

    const service = new AuthService(
      dataSource,
      {} as UserRepository,
      sessionRepo,
      {} as OAuthAccountRepository,
      new PasswordService(),
      tokenService,
      new AuthMapper(),
      new OAuthStrategyRegistry([new GoogleOAuthStrategy(), new FacebookOAuthStrategy()]),
      eventEmitter,
    );

    await expect(
      service.refresh(
        { refreshToken: rawRefreshToken },
        { ipAddress: '127.0.0.1', userAgent: 'Vitest', correlationId: 'req-reuse-1' },
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(sessionRepo.revokeFamily).toHaveBeenCalledWith(
      alreadyRotatedSession.familyId,
      'reuse_detected',
      expect.any(Date),
      expect.anything(),
    );
    expect(eventEmitter.emitAsync).toHaveBeenCalledWith(
      DOMAIN_EVENT.AUDIT_LOG_RECORD,
      expect.objectContaining({
        actorId: user.id,
        actorRole: user.role,
        action: DOMAIN_EVENT.AUTH_REFRESH_REUSE_DETECTED,
        targetType: 'user_session',
        targetId: alreadyRotatedSession.id,
        correlationId: 'req-reuse-1',
      }),
    );
  });

  it('rejects login for suspended accounts with 403 Forbidden', async () => {
    const passwordService = new PasswordService();
    const hash = await passwordService.hash('ValidPassword123!');
    const suspendedUser = makeUser({ passwordHash: hash, status: 'suspended' });

    const userRepo = {
      findByEmail: vi.fn().mockResolvedValue(suspendedUser),
    } as unknown as UserRepository;

    const eventEmitter = {
      emitAsync: vi.fn().mockResolvedValue([]),
    } as unknown as EventEmitter2;

    const service = new AuthService(
      {} as DataSource,
      userRepo,
      {} as UserSessionRepository,
      {} as OAuthAccountRepository,
      passwordService,
      new TokenService(createConfigService()),
      new AuthMapper(),
      new OAuthStrategyRegistry([new GoogleOAuthStrategy(), new FacebookOAuthStrategy()]),
      eventEmitter,
    );

    await expect(
      service.login(
        { email: suspendedUser.email, password: 'ValidPassword123!' },
        { ipAddress: null, userAgent: null },
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
