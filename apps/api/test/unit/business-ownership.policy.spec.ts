import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PolicyContext } from '../../src/common/policies/authorization.policy.js';
import type { RequestWithUser } from '../../src/common/ports/user-read.port.js';
import { BusinessOwnershipPolicy } from '../../src/modules/directory/policies/business-ownership.policy.js';
import type { BusinessListingRepository } from '../../src/modules/directory/repositories/business-listing.repository.js';

function makeContext(
  role: 'member' | 'business_owner' | 'moderator' | 'admin',
  userId: number,
  paramId?: string,
): PolicyContext {
  const request = {
    params: paramId === undefined ? {} : { id: paramId },
  } as unknown as RequestWithUser;

  return {
    user: {
      id: userId,
      email: `${role}-${userId}@borsa.ro`,
      role,
      sessionId: 1,
    },
    request,
  };
}

describe('BusinessOwnershipPolicy', () => {
  it('allows the listing owner and blocks non-owners or unowned listings', async () => {
    const findById = vi.fn().mockResolvedValue({ id: 10, ownerId: 42 });
    const repo = { findById } as unknown as BusinessListingRepository;
    const policy = new BusinessOwnershipPolicy(repo);

    await expect(policy.canAccess(makeContext('business_owner', 42, '10'))).resolves.toBe(true);
    await expect(policy.canAccess(makeContext('business_owner', 99, '10'))).resolves.toBe(false);
    await expect(policy.canAccess(makeContext('member', 99, '10'))).resolves.toBe(false);

    findById.mockResolvedValueOnce({ id: 11, ownerId: null });
    await expect(policy.canAccess(makeContext('business_owner', 42, '11'))).resolves.toBe(false);
  });

  it('bypasses ownership check for moderator and admin roles', async () => {
    const findById = vi.fn();
    const repo = { findById } as unknown as BusinessListingRepository;
    const policy = new BusinessOwnershipPolicy(repo);

    await expect(policy.canAccess(makeContext('moderator', 5, '10'))).resolves.toBe(true);
    await expect(policy.canAccess(makeContext('admin', 1, '10'))).resolves.toBe(true);
    expect(findById).not.toHaveBeenCalled();
  });

  it('throws BadRequestException on invalid id param and NotFoundException when missing', async () => {
    const findById = vi.fn().mockResolvedValue(null);
    const repo = { findById } as unknown as BusinessListingRepository;
    const policy = new BusinessOwnershipPolicy(repo);

    await expect(policy.canAccess(makeContext('business_owner', 42, 'abc'))).rejects.toThrow(
      BadRequestException,
    );
    await expect(policy.canAccess(makeContext('business_owner', 42, '999'))).rejects.toThrow(
      NotFoundException,
    );
  });
});
