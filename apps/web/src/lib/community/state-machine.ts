import { COMMUNITY_POST_STATUS, type CommunityPostStatus } from '@borsa/shared';

export interface OwnerPostAllowedActions {
  readonly canEdit: boolean;
  readonly canSubmit: boolean;
  readonly canArchive: boolean;
  readonly canDelete: boolean;
  readonly isPubliclyVisible: boolean;
}

/**
 * Mirrors `apps/api/src/modules/community/community-post-state-machine.ts`
 * and `CommunityService.update` rules for owner actions.
 */
export function getOwnerPostAllowedActions(status: CommunityPostStatus): OwnerPostAllowedActions {
  switch (status) {
    case COMMUNITY_POST_STATUS.DRAFT:
    case COMMUNITY_POST_STATUS.REJECTED:
      return {
        canEdit: true,
        canSubmit: true,
        canArchive: true,
        canDelete: true,
        isPubliclyVisible: false,
      };
    case COMMUNITY_POST_STATUS.PENDING_REVIEW:
    case COMMUNITY_POST_STATUS.FLAGGED:
      return {
        canEdit: false,
        canSubmit: false,
        canArchive: true,
        canDelete: true,
        isPubliclyVisible: false,
      };
    case COMMUNITY_POST_STATUS.PUBLISHED:
      return {
        canEdit: false,
        canSubmit: false,
        canArchive: true,
        canDelete: true,
        isPubliclyVisible: true,
      };
    case COMMUNITY_POST_STATUS.ARCHIVED:
      return {
        canEdit: false,
        canSubmit: false,
        canArchive: false,
        canDelete: true,
        isPubliclyVisible: false,
      };
  }
}
