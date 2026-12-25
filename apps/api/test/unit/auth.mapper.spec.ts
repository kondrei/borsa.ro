import { describe, expect, it } from 'vitest';
import { AuthMapper } from '../../src/modules/auth/auth.mapper.js';
import type { UserSessionEntity } from '../../src/modules/auth/entities/user-session.entity.js';
import type { UserEntity } from '../../src/modules/auth/entities/user.entity.js';

describe('AuthMapper', () => {
  const mapper = new AuthMapper();

  it('maps UserEntity to AuthUserResponse without leaking passwordHash or internal fields', () => {
    const now = new Date('2026-12-25T10:00:00.000Z');
    const entity = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'ion@borsa.ro',
      passwordHash: '$argon2id$secret-hash',
      displayName: 'Ion Pop',
      role: 'member',
      status: 'active',
      emailVerifiedAt: null,
      lastLoginAt: now,
      version: 2,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    } as UserEntity;

    const dto = mapper.toUserResponse(entity);

    expect(dto).toEqual({
      id: entity.id,
      email: 'ion@borsa.ro',
      displayName: 'Ion Pop',
      role: 'member',
      status: 'active',
      emailVerifiedAt: null,
      lastLoginAt: '2026-12-25T10:00:00.000Z',
      createdAt: '2026-12-25T10:00:00.000Z',
    });
    expect('passwordHash' in dto).toBe(false);
    expect('version' in dto).toBe(false);
  });

  it('maps UserSessionEntity to AuthSessionResponse without leaking tokenHash', () => {
    const createdAt = new Date('2026-12-25T10:00:00.000Z');
    const expiresAt = new Date('2027-01-01T10:00:00.000Z');
    const session = {
      id: '22222222-2222-4222-8222-222222222222',
      userId: '11111111-1111-4111-8111-111111111111',
      familyId: '33333333-3333-4333-8333-333333333333',
      tokenHash: 'abcdef1234567890',
      expiresAt,
      revokedAt: null,
      revokedReason: null,
      replacedBySessionId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest/1.0',
      lastUsedAt: null,
      version: 1,
      createdAt,
      updatedAt: createdAt,
      deletedAt: null,
    } as UserSessionEntity;

    const dto = mapper.toSessionResponse(session, session.id);

    expect(dto).toEqual({
      id: session.id,
      familyId: session.familyId,
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest/1.0',
      createdAt: '2026-12-25T10:00:00.000Z',
      lastUsedAt: null,
      expiresAt: '2027-01-01T10:00:00.000Z',
      isCurrent: true,
    });
    expect('tokenHash' in dto).toBe(false);
  });
});
