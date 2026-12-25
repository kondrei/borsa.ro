import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { CHECK_POLICIES_KEY } from '../decorators/check-policies.decorator.js';
import type { PolicyConstructor } from '../policies/authorization.policy.js';
import type { RequestWithUser } from '../ports/user-read.port.js';

@Injectable()
export class PolicyGuard implements CanActivate {
  public constructor(
    private readonly reflector: Reflector,
    private readonly moduleRef: ModuleRef,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const policies = this.reflector.getAllAndOverride<readonly PolicyConstructor[] | undefined>(
      CHECK_POLICIES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!policies || policies.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication is required.');
    }

    for (const PolicyClass of policies) {
      const policy = this.moduleRef.get(PolicyClass, { strict: false });
      const allowed = await policy.canAccess({ user, request });
      if (!allowed) {
        throw new ForbiddenException('You do not have permission to access this resource.');
      }
    }

    return true;
  }
}
