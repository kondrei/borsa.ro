import { USER_ACTION_TOKEN_PURPOSE, USER_ROLE, USER_STATUS } from '@borsa/shared';
import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import type { DataSource, EntityManager } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { DOMAIN_EVENT } from '../../src/common/events/domain-events.js';
import type { MailProviderPort } from '../../src/common/ports/mail-provider.port.js';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnv } from '../../src/core/config/env.schema.js';
import { AdminUsersService } from '../../src/modules/auth/admin-users.service.js';
import { AuthCredentialsService } from '../../src/modules/auth/auth-credentials.service.js';
import { AuthMapper } from '../../src/modules/auth/auth.mapper.js';
import type { UserActionTokenEntity } from '../../src/modules/auth/entities/user-action-token.entity.js';
import type { UserEntity } from '../../src/modules/auth/entities/user.entity.js';
import { PasswordService } from '../../src/modules/auth/password.service.js';
import type { UserActionTokenRepository } from '../../src/modules/auth/repositories/user-action-token.repository.js';
import type { UserSessionRepository } from '../../src/modules/auth/repositories/user-session.repository.js';
import type { UserRepository } from '../../src/modules/auth/repositories/user.repository.js';
import { TokenService } from '../../src/modules/auth/token.service.js';
import { UsersService } from '../../src/modules/auth/users.service.js';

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
  const now = new Date('2026-12-27T10:00:00.000Z');
  return {
    id: 1,
    email: 'member@borsa.ro',
    passwordHash: '$argon2id$hash',
    displayName: 'Borsa Member',
    role: USER_ROLE.MEMBER,
    status: USER_STATUS.ACTIVE,
    emailVerifiedAt: null,
    lastLoginAt: null,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

function createMockDataSource(): DataSource {
  return {
    transaction: vi.fn(async <T>(cb: (manager: EntityManager) => Promise<T>) =>
      cb({} as EntityManager),
    ),
  } as unknown as DataSource;
}

describe('Chapter 9 Account Self-Service & Admin User Ops (unit)', () => {
  it('updates displayName via UsersService and emits user.profile_updated', async () => {
    const user = makeUser();
    const userRepo = {
      findById: vi.fn().mockResolvedValue(user),
      updateDisplayName: vi.fn().mockResolvedValue(true),
    } as unknown as UserRepository;
    const eventEmitter = {
      emitAsync: vi.fn().mockResolvedValue([]),
    } as unknown as EventEmitter2;

    const service = new UsersService(
      createMockDataSource(),
      userRepo,
      new AuthMapper(),
      eventEmitter,
    );

    const updated = await service.updateMe(
      { id: user.id, email: user.email, role: user.role, sessionId: 10 },
      { displayName: 'New Name' },
      'corr-1',
    );

    expect(updated.displayName).toBe('New Name');
    expect(userRepo.updateDisplayName).toHaveBeenCalledWith(user.id, 'New Name', expect.anything());
    expect(eventEmitter.emitAsync).toHaveBeenCalledWith(
      DOMAIN_EVENT.AUDIT_LOG_RECORD,
      expect.objectContaining({
        action: DOMAIN_EVENT.USER_PROFILE_UPDATED,
        targetId: user.id,
        correlationId: 'corr-1',
      }),
    );
  });

  it('rejects changePassword when current password is wrong', async () => {
    const passwordService = new PasswordService();
    const realHash = await passwordService.hash('ValidPassword123!');
    const user = makeUser({ passwordHash: realHash });

    const service = new AuthCredentialsService(
      createMockDataSource(),
      { findById: vi.fn().mockResolvedValue(user) } as unknown as UserRepository,
      {} as UserSessionRepository,
      {} as UserActionTokenRepository,
      passwordService,
      new TokenService(createConfigService()),
      createConfigService(),
      { sendMail: vi.fn() } as unknown as MailProviderPort,
      new AuthMapper(),
      { emitAsync: vi.fn() } as unknown as EventEmitter2,
    );

    await expect(
      service.changePassword(
        { id: user.id, email: user.email, role: user.role, sessionId: 5 },
        { currentPassword: 'WrongPassword123!', newPassword: 'BrandNewPassword123!' },
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('keeps forgotPassword enumeration-safe for unknown emails', async () => {
    const mailProvider: MailProviderPort = {
      sendMail: vi.fn(),
    };
    const eventEmitter = {
      emitAsync: vi.fn().mockResolvedValue([]),
    } as unknown as EventEmitter2;

    const service = new AuthCredentialsService(
      createMockDataSource(),
      { findByEmail: vi.fn().mockResolvedValue(null) } as unknown as UserRepository,
      {} as UserSessionRepository,
      {} as UserActionTokenRepository,
      new PasswordService(),
      new TokenService(createConfigService()),
      createConfigService(),
      mailProvider,
      new AuthMapper(),
      eventEmitter,
    );

    const result = await service.forgotPassword({ email: 'nobody@borsa.ro' });
    expect(result).toEqual({ accepted: true });
    expect(mailProvider.sendMail).not.toHaveBeenCalled();
    expect(eventEmitter.emitAsync).not.toHaveBeenCalled();
  });

  it('rejects replayed and expired password reset tokens', async () => {
    const user = makeUser();
    const usedToken: UserActionTokenEntity = {
      id: 11,
      userId: user.id,
      purpose: USER_ACTION_TOKEN_PURPOSE.PASSWORD_RESET,
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: new Date(),
      revokedAt: null,
      metadata: null,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      user,
    };

    const actionTokenRepo = {
      findByTokenHashAndPurpose: vi.fn().mockResolvedValue(usedToken),
    } as unknown as UserActionTokenRepository;

    const service = new AuthCredentialsService(
      createMockDataSource(),
      {} as UserRepository,
      {} as UserSessionRepository,
      actionTokenRepo,
      new PasswordService(),
      new TokenService(createConfigService()),
      createConfigService(),
      { sendMail: vi.fn() } as unknown as MailProviderPort,
      new AuthMapper(),
      { emitAsync: vi.fn() } as unknown as EventEmitter2,
    );

    await expect(
      service.resetPassword({
        token: 'a'.repeat(32),
        newPassword: 'BrandNewPassword123!',
      }),
    ).rejects.toThrow(ConflictException);

    (actionTokenRepo.findByTokenHashAndPurpose as ReturnType<typeof vi.fn>).mockResolvedValue({
      ...usedToken,
      usedAt: null,
      expiresAt: new Date(Date.now() - 10_000),
    });

    await expect(
      service.resetPassword({
        token: 'a'.repeat(32),
        newPassword: 'BrandNewPassword123!',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks admin self-suspension with 409 Conflict', async () => {
    const service = new AdminUsersService(
      createMockDataSource(),
      {} as UserRepository,
      {} as UserSessionRepository,
      {} as UserActionTokenRepository,
      new TokenService(createConfigService()),
      createConfigService(),
      { sendMail: vi.fn() } as unknown as MailProviderPort,
      new AuthMapper(),
      { emitAsync: vi.fn() } as unknown as EventEmitter2,
    );

    await expect(
      service.updateUserStatus(
        42,
        { id: 42, email: 'admin@borsa.ro', role: USER_ROLE.ADMIN, sessionId: 1 },
        { status: USER_STATUS.SUSPENDED, reason: 'self test' },
        null,
      ),
    ).rejects.toThrow(ConflictException);
  });
});
