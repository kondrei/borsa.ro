import { ROLE_GROUPS, type UserRole } from '@borsa/shared';
import type { AuthorizationPolicy, PolicyContext } from './authorization.policy.js';

export abstract class OwnershipPolicy implements AuthorizationPolicy {
  protected readonly bypassRoles: readonly UserRole[] = ROLE_GROUPS.ADMIN_ONLY;

  protected abstract resolveOwnerId(context: PolicyContext): Promise<string | null>;

  public async canAccess(context: PolicyContext): Promise<boolean> {
    if (this.bypassRoles.includes(context.user.role)) {
      return true;
    }

    const ownerId = await this.resolveOwnerId(context);
    if (ownerId === null) {
      return false;
    }

    return ownerId === context.user.id;
  }
}
