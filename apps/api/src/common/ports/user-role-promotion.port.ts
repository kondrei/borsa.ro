import type { EntityManager } from 'typeorm';

export const USER_ROLE_PROMOTION_PORT = Symbol('USER_ROLE_PROMOTION_PORT');

export interface UserRolePromotionPort {
  /**
   * Promotes a user from `member` to `business_owner` without downgrading higher-privileged roles.
   * Returns `true` if the user's role was updated, `false` otherwise.
   */
  promoteToBusinessOwner(userId: number, manager?: EntityManager): Promise<boolean>;
}
