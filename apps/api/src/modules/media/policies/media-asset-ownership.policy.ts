import { ROLE_GROUPS, type UserRole } from '@borsa/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { PolicyContext } from '../../../common/policies/authorization.policy.js';
import { OwnershipPolicy } from '../../../common/policies/ownership.policy.js';
import { MediaAssetRepository } from '../repositories/media-asset.repository.js';

@Injectable()
export class MediaAssetOwnershipPolicy extends OwnershipPolicy {
  protected override readonly bypassRoles: readonly UserRole[] = ROLE_GROUPS.MODERATION;

  public constructor(private readonly mediaAssetRepository: MediaAssetRepository) {
    super();
  }

  protected override async resolveOwnerId(context: PolicyContext): Promise<string | null> {
    const rawId = context.request.params['id'];
    const id = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!id) {
      return null;
    }

    const asset = await this.mediaAssetRepository.findById(id);
    if (!asset) {
      throw new NotFoundException('Media asset not found.');
    }

    return asset.ownerId;
  }
}
