import { EntityIdParamSchema, ROLE_GROUPS, type UserRole } from '@borsa/shared';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PolicyContext } from '../../../common/policies/authorization.policy.js';
import { OwnershipPolicy } from '../../../common/policies/ownership.policy.js';
import { BusinessListingRepository } from '../repositories/business-listing.repository.js';

@Injectable()
export class BusinessOwnershipPolicy extends OwnershipPolicy {
  protected override readonly bypassRoles: readonly UserRole[] = ROLE_GROUPS.MODERATION;

  public constructor(private readonly businessListingRepository: BusinessListingRepository) {
    super();
  }

  protected override async resolveOwnerId(context: PolicyContext): Promise<number | null> {
    const rawId = context.request.params['id'];
    const id = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!id) {
      return null;
    }

    const parsed = EntityIdParamSchema.safeParse(id);
    if (!parsed.success) {
      throw new BadRequestException('Invalid id parameter.');
    }

    const listing = await this.businessListingRepository.findById(parsed.data);
    if (!listing) {
      throw new NotFoundException('Business listing not found.');
    }

    return listing.ownerId;
  }
}
