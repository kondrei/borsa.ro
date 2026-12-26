import { EntityIdParamSchema, ROLE_GROUPS, type UserRole } from '@borsa/shared';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PolicyContext } from '../../../common/policies/authorization.policy.js';
import { OwnershipPolicy } from '../../../common/policies/ownership.policy.js';
import { EventRepository } from '../repositories/event.repository.js';

@Injectable()
export class EventOwnershipPolicy extends OwnershipPolicy {
  protected override readonly bypassRoles: readonly UserRole[] = ROLE_GROUPS.MODERATION;

  public constructor(private readonly eventRepository: EventRepository) {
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

    const event = await this.eventRepository.findById(parsed.data);
    if (!event) {
      throw new NotFoundException('Event not found.');
    }

    return event.organizerId;
  }
}
