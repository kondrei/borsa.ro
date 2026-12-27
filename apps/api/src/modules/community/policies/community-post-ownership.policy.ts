import { EntityIdParamSchema, ROLE_GROUPS, type UserRole } from '@borsa/shared';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PolicyContext } from '../../../common/policies/authorization.policy.js';
import { OwnershipPolicy } from '../../../common/policies/ownership.policy.js';
import { CommunityPostRepository } from '../repositories/community-post.repository.js';

@Injectable()
export class CommunityPostOwnershipPolicy extends OwnershipPolicy {
  protected override readonly bypassRoles: readonly UserRole[] = ROLE_GROUPS.MODERATION;

  public constructor(private readonly communityPostRepository: CommunityPostRepository) {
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

    const post = await this.communityPostRepository.findById(parsed.data);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }

    return post.authorId;
  }
}
