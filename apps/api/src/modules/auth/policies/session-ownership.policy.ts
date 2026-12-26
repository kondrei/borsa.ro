import { EntityIdParamSchema } from '@borsa/shared';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PolicyContext } from '../../../common/policies/authorization.policy.js';
import { OwnershipPolicy } from '../../../common/policies/ownership.policy.js';
import { UserSessionRepository } from '../repositories/user-session.repository.js';

@Injectable()
export class SessionOwnershipPolicy extends OwnershipPolicy {
  public constructor(private readonly sessionRepository: UserSessionRepository) {
    super();
  }

  protected override async resolveOwnerId(context: PolicyContext): Promise<number | null> {
    const rawSessionId = context.request.params['sessionId'];
    const sessionId = Array.isArray(rawSessionId) ? rawSessionId[0] : rawSessionId;
    if (!sessionId) {
      return null;
    }

    const parsed = EntityIdParamSchema.safeParse(sessionId);
    if (!parsed.success) {
      throw new BadRequestException('Invalid sessionId parameter.');
    }

    const session = await this.sessionRepository.findById(parsed.data);
    if (!session) {
      throw new NotFoundException('Session not found.');
    }

    return session.userId;
  }
}
