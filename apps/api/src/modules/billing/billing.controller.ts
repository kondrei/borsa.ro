import {
  CancelSubscriptionRequestSchema,
  CreateSubscriptionRequestSchema,
  IdParamSchema,
  ListPlansQuerySchema,
  ListSubscriptionsQuerySchema,
  type CancelSubscriptionRequest,
  type CreateSubscriptionRequest,
  type EFacturaPayloadResponse,
  type IdParam,
  type ListPlansQuery,
  type ListSubscriptionsQuery,
  type PlanResponse,
  type SubscriptionResponse,
} from '@borsa/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CheckPolicies } from '../../common/decorators/check-policies.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { PaginatedResult } from '../../common/pagination/paginated-result.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { BillingService } from './billing.service.js';
import { BillingFeatureGuard, RequireBillingFeature } from './guards/billing-feature.guard.js';
import { SubscriptionOwnershipPolicy } from './policies/subscription-ownership.policy.js';

@ApiTags('Billing')
@Controller('billing')
@UseGuards(BillingFeatureGuard)
@RequireBillingFeature('billing')
export class BillingController {
  public constructor(private readonly billingService: BillingService) {}

  @Public()
  @Throttle({ public: { limit: 30, ttl: 60000 } })
  @Get('plans')
  public listPlans(
    @Query({ schema: ListPlansQuerySchema }) query: ListPlansQuery,
  ): Promise<PaginatedResult<PlanResponse>> {
    return this.billingService.listPublicPlans(query);
  }

  @ApiBearerAuth()
  @Post('subscriptions')
  @HttpCode(HttpStatus.CREATED)
  public createSubscription(
    @Body({ schema: CreateSubscriptionRequestSchema }) body: CreateSubscriptionRequest,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<SubscriptionResponse> {
    return this.billingService.createSubscription(body, user, extractCorrelationId(request));
  }

  @ApiBearerAuth()
  @Get('subscriptions/me')
  public listMySubscriptions(
    @Query({ schema: ListSubscriptionsQuerySchema }) query: ListSubscriptionsQuery,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResult<SubscriptionResponse>> {
    return this.billingService.listMySubscriptions(user.id, query);
  }

  @ApiBearerAuth()
  @CheckPolicies(SubscriptionOwnershipPolicy)
  @Get('subscriptions/:id')
  public getSubscription(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<SubscriptionResponse> {
    return this.billingService.getSubscriptionById(params.id);
  }

  @ApiBearerAuth()
  @CheckPolicies(SubscriptionOwnershipPolicy)
  @Post('subscriptions/:id/cancel')
  @HttpCode(HttpStatus.OK)
  public cancelSubscription(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: CancelSubscriptionRequestSchema }) body: CancelSubscriptionRequest,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<SubscriptionResponse> {
    return this.billingService.cancelSubscription(
      params.id,
      body,
      user,
      extractCorrelationId(request),
    );
  }

  @ApiBearerAuth()
  @CheckPolicies(SubscriptionOwnershipPolicy)
  @Get('subscriptions/:id/efactura')
  public exportEFactura(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<EFacturaPayloadResponse> {
    return this.billingService.exportEFactura(params.id);
  }
}
