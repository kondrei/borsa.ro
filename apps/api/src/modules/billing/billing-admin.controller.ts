import {
  CreatePlanRequestSchema,
  IdParamSchema,
  ListPlansQuerySchema,
  ListSubscriptionsQuerySchema,
  ListWebhookEventsQuerySchema,
  USER_ROLE,
  UpdatePlanRequestSchema,
  type CreatePlanRequest,
  type IdParam,
  type ListPlansQuery,
  type ListSubscriptionsQuery,
  type ListWebhookEventsQuery,
  type PaymentWebhookEventResponse,
  type PlanResponse,
  type SubscriptionResponse,
  type UpdatePlanRequest,
} from '@borsa/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { PaginatedResult } from '../../common/pagination/paginated-result.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { BillingService } from './billing.service.js';

@ApiTags('admin billing')
@ApiBearerAuth()
@Roles(USER_ROLE.ADMIN)
@Controller('admin/billing')
export class BillingAdminController {
  public constructor(private readonly billingService: BillingService) {}

  @Get('plans')
  public listPlans(
    @Query({ schema: ListPlansQuerySchema }) query: ListPlansQuery,
  ): Promise<PaginatedResult<PlanResponse>> {
    return this.billingService.listAdminPlans(query);
  }

  @Post('plans')
  @HttpCode(HttpStatus.CREATED)
  public createPlan(
    @Body({ schema: CreatePlanRequestSchema }) body: CreatePlanRequest,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<PlanResponse> {
    return this.billingService.createPlan(body, user, extractCorrelationId(request));
  }

  @Patch('plans/:id')
  public updatePlan(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdatePlanRequestSchema }) body: UpdatePlanRequest,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<PlanResponse> {
    return this.billingService.updatePlan(params.id, body, user, extractCorrelationId(request));
  }

  @Get('subscriptions')
  public listSubscriptions(
    @Query({ schema: ListSubscriptionsQuerySchema }) query: ListSubscriptionsQuery,
  ): Promise<PaginatedResult<SubscriptionResponse>> {
    return this.billingService.listAdminSubscriptions(query);
  }

  @Get('webhooks')
  public listWebhookEvents(
    @Query({ schema: ListWebhookEventsQuerySchema }) query: ListWebhookEventsQuery,
  ): Promise<PaginatedResult<PaymentWebhookEventResponse>> {
    return this.billingService.listWebhookEvents(query);
  }
}
