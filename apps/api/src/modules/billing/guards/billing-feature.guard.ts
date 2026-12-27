import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  NotFoundException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppConfigService } from '../../../core/config/app-config.service.js';

export type BillingFeatureFlag = 'billing' | 'webhooks';

export const BILLING_FEATURE_METADATA_KEY = 'borsa:billing_feature_flag';

export const RequireBillingFeature = (
  feature: BillingFeatureFlag,
): MethodDecorator & ClassDecorator => SetMetadata(BILLING_FEATURE_METADATA_KEY, feature);

@Injectable()
export class BillingFeatureGuard implements CanActivate {
  public constructor(
    private readonly reflector: Reflector,
    private readonly config: AppConfigService,
  ) {}

  public canActivate(context: ExecutionContext): boolean {
    const requiredFeature = this.reflector.getAllAndOverride<BillingFeatureFlag | undefined>(
      BILLING_FEATURE_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredFeature) {
      return true;
    }

    const enabled =
      requiredFeature === 'billing'
        ? this.config.billingEnabled
        : this.config.billingWebhooksEnabled;

    if (!enabled) {
      throw new NotFoundException('Billing feature is currently disabled.');
    }

    return true;
  }
}
