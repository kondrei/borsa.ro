import {
  BadRequestException,
  type ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { ModuleRef, Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { PolicyGuard } from '../../src/common/guards/policy.guard.js';
import { RolesGuard } from '../../src/common/guards/roles.guard.js';
import type { AuthenticatedUser } from '../../src/common/ports/user-read.port.js';
import { SessionOwnershipPolicy } from '../../src/modules/auth/policies/session-ownership.policy.js';
import type { UserSessionRepository } from '../../src/modules/auth/repositories/user-session.repository.js';

function createHttpContext(user?: AuthenticatedUser, params: Record<string, string> = {}): ExecutionContext {
  const request = {
    user,
    params,
  };
  return {
    getHandler: () => () => undefined,
    getClass: () => class DummyController {},
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard, PolicyGuard & SessionOwnershipPolicy', () => {
  const memberUser: AuthenticatedUser = {
    id: 1,
    email: 'member@borsa.ro',
    role: 'member',
    sessionId: 2,
  };

  const adminUser: AuthenticatedUser = {
    id: 9,
    email: 'admin@borsa.ro',
    role: 'admin',
    sessionId: 8,
  };

  it('RolesGuard allows matching role and throws 403 for wrong role', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['moderator', 'admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createHttpContext(adminUser))).toBe(true);
    expect(() => guard.canActivate(createHttpContext(memberUser))).toThrow(ForbiddenException);
  });

  it('SessionOwnershipPolicy allows session owner and admin, denies other members', async () => {
    const sessionRepo = {
      findById: vi.fn().mockResolvedValue({
        id: 2,
        userId: memberUser.id,
      }),
    } as unknown as UserSessionRepository;

    const policy = new SessionOwnershipPolicy(sessionRepo);
    const req = { params: { sessionId: '2' } } as unknown as Request;

    expect(await policy.canAccess({ user: memberUser, request: req })).toBe(true);
    expect(await policy.canAccess({ user: adminUser, request: req })).toBe(true);
    expect(
      await policy.canAccess({
        user: { ...memberUser, id: 3 },
        request: req,
      }),
    ).toBe(false);
  });

  it('SessionOwnershipPolicy throws 404 when target session does not exist and 400 for non-numeric IDs', async () => {
    const sessionRepo = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as UserSessionRepository;

    const policy = new SessionOwnershipPolicy(sessionRepo);
    const req = { params: { sessionId: '999' } } as unknown as Request;

    await expect(policy.canAccess({ user: memberUser, request: req })).rejects.toThrow(
      NotFoundException,
    );

    const invalidReq = {
      params: { sessionId: '11111111-1111-4111-8111-111111111111' },
    } as unknown as Request;
    await expect(policy.canAccess({ user: memberUser, request: invalidReq })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('PolicyGuard resolves policies via ModuleRef and throws 403 when denied', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([SessionOwnershipPolicy]),
    } as unknown as Reflector;
    const moduleRef = {
      get: vi.fn().mockReturnValue({
        canAccess: vi.fn().mockResolvedValue(false),
      }),
    } as unknown as ModuleRef;

    const guard = new PolicyGuard(reflector, moduleRef);

    await expect(
      guard.canActivate(
        createHttpContext(memberUser, { sessionId: '2' }),
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
