import { ROLE_GROUPS } from '@borsa/shared';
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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CheckPolicies, CurrentUser, Roles } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { BusinessClaimsService } from './business-claims.service.js';
import {
  type BusinessClaimResponse,
  type CreateBusinessClaimRequest,
  CreateBusinessClaimRequestSchema,
  type IdParam,
  IdParamSchema,
  type ListBusinessClaimsQuery,
  ListBusinessClaimsQuerySchema,
  type PaginatedResult,
  type PaginationQuery,
  PaginationQuerySchema,
  type ReviewBusinessClaimRequest,
  ReviewBusinessClaimRequestSchema,
} from './directory.dto.js';
import { BusinessClaimOwnershipPolicy } from './policies/business-claim-ownership.policy.js';

@ApiTags('business-claims')
@Controller('business-claims')
export class BusinessClaimsController {
  public constructor(private readonly businessClaimsService: BusinessClaimsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit an ownership claim request for an unowned business listing' })
  public create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: CreateBusinessClaimRequestSchema }) body: CreateBusinessClaimRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<BusinessClaimResponse> {
    return this.businessClaimsService.create(user, body, extractCorrelationId(request));
  }

  @Get('mine')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List business claim requests submitted by the current user' })
  public listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: PaginationQuerySchema }) query: PaginationQuery,
  ): Promise<PaginatedResult<BusinessClaimResponse>> {
    return this.businessClaimsService.listMine(user, query);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all business claim requests (moderation queue)' })
  public listAll(
    @Query({ schema: ListBusinessClaimsQuerySchema }) query: ListBusinessClaimsQuery,
  ): Promise<PaginatedResult<BusinessClaimResponse>> {
    return this.businessClaimsService.listAll(query);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id/review')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Approve or reject a pending business claim (approval assigns ownership and promotes member to business_owner)',
  })
  public review(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() reviewer: AuthenticatedUser,
    @Body({ schema: ReviewBusinessClaimRequestSchema }) body: ReviewBusinessClaimRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<BusinessClaimResponse> {
    return this.businessClaimsService.review(
      params.id,
      reviewer,
      body,
      extractCorrelationId(request),
    );
  }

  @CheckPolicies(BusinessClaimOwnershipPolicy)
  @Patch(':id/withdraw')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Withdraw a pending business claim request (claimant or moderation)' })
  public withdraw(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<BusinessClaimResponse> {
    return this.businessClaimsService.withdraw(params.id, user, extractCorrelationId(request));
  }
}
