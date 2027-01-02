import { ROLE_GROUPS } from '@borsa/shared';
import {
  Body,
  Controller,
  Delete,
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
import { CheckPolicies, CurrentUser, Public, Roles } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { BusinessesService } from './businesses.service.js';
import {
  type BusinessListingResponse,
  type CreateBusinessListingRequest,
  CreateBusinessListingRequestSchema,
  type DeleteDirectoryResourceResponse,
  type DirectoryLocaleQuery,
  DirectoryLocaleQuerySchema,
  type IdParam,
  IdParamSchema,
  type ListBusinessesQuery,
  ListBusinessesQuerySchema,
  type ManageListBusinessesQuery,
  ManageListBusinessesQuerySchema,
  type ModerateBusinessListingRequest,
  ModerateBusinessListingRequestSchema,
  type PaginatedResult,
  type SlugParam,
  SlugParamSchema,
  type TransitionBusinessStatusRequest,
  TransitionBusinessStatusRequestSchema,
  type UpdateBusinessListingRequest,
  UpdateBusinessListingRequestSchema,
} from './directory.dto.js';
import { BusinessOwnershipPolicy } from './policies/business-ownership.policy.js';

@ApiTags('businesses')
@Controller('businesses')
export class BusinessesController {
  public constructor(private readonly businessesService: BusinessesService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'List published business listings with type, featured, verified, locale, and bounding-box filters',
  })
  public listPublished(
    @Query({ schema: ListBusinessesQuerySchema }) query: ListBusinessesQuery,
  ): Promise<PaginatedResult<BusinessListingResponse>> {
    return this.businessesService.listPublished(query);
  }

  @Public()
  @Get('by-slug/:slug')
  @ApiOperation({ summary: 'Get a published business listing by slug with locale fallback' })
  public getPublishedBySlug(
    @Param({ schema: SlugParamSchema }) params: SlugParam,
    @Query({ schema: DirectoryLocaleQuerySchema }) query: DirectoryLocaleQuery,
  ): Promise<BusinessListingResponse> {
    return this.businessesService.getPublishedBySlug(params.slug, query.locale);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'List all business listings across statuses with search and moderation filters (moderator/admin)',
  })
  public listManage(
    @Query({ schema: ManageListBusinessesQuerySchema }) query: ManageListBusinessesQuery,
  ): Promise<PaginatedResult<BusinessListingResponse>> {
    return this.businessesService.listAll(query);
  }

  @CheckPolicies(BusinessOwnershipPolicy)
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get a business listing by ID (listing owner or moderation access)',
  })
  public getById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Query({ schema: DirectoryLocaleQuerySchema }) query: DirectoryLocaleQuery,
  ): Promise<BusinessListingResponse> {
    return this.businessesService.getById(params.id, query.locale);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new draft business listing with translations' })
  public create(
    @Body({ schema: CreateBusinessListingRequestSchema }) body: CreateBusinessListingRequest,
  ): Promise<BusinessListingResponse> {
    return this.businessesService.create(body);
  }

  @CheckPolicies(BusinessOwnershipPolicy)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update business listing details and translations (listing owner or moderation)',
  })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdateBusinessListingRequestSchema }) body: UpdateBusinessListingRequest,
  ): Promise<BusinessListingResponse> {
    return this.businessesService.update(params.id, body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id/moderation')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update privileged moderation fields (isFeatured, isVerified, ownerId)',
  })
  public moderate(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: ModerateBusinessListingRequestSchema })
    body: ModerateBusinessListingRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<BusinessListingResponse> {
    return this.businessesService.moderate(params.id, body, user, extractCorrelationId(request));
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Transition business listing status (draft/published/suspended/archived)',
  })
  public transitionStatus(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: TransitionBusinessStatusRequestSchema })
    body: TransitionBusinessStatusRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<BusinessListingResponse> {
    return this.businessesService.transitionStatus(
      params.id,
      body,
      user,
      extractCorrelationId(request),
    );
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete a business listing' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<DeleteDirectoryResourceResponse> {
    return this.businessesService.deleteById(params.id, user, extractCorrelationId(request));
  }
}
