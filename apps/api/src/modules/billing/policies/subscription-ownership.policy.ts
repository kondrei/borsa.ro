import { EntityIdParamSchema, USER_ROLE, type UserRole } from '@borsa/shared';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PolicyContext } from '../../../common/policies/authorization.policy.js';
import { OwnershipPolicy } from '../../../common/policies/ownership.policy.js';
import { SubscriptionRepository } from '../repositories/subscription.repository.js';

@Injectable()
export class SubscriptionOwnershipPolicy extends OwnershipPolicy {
  protected override readonly bypassRoles: readonly UserRole[] = [USER_ROLE.ADMIN];

  public constructor(private readonly subscriptionRepository: SubscriptionRepository) {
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

    const subscription = await this.subscriptionRepository.findById(parsed.data);
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    return subscription.userId;
  }
}
