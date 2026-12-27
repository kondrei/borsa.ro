import {
  type CommunityPostDetailResponse,
  type CommunityPostPublicResponse,
  type CreateCommunityPostRequest,
  CreateCommunityPostRequestSchema,
  type DeleteCommunityPostResponse,
  type IdParam,
  IdParamSchema,
  type ListCommunityPostsQuery,
  ListCommunityPostsQuerySchema,
  type ListMyCommunityPostsQuery,
  ListMyCommunityPostsQuerySchema,
  type PaginatedResult,
  type UpdateCommunityPostRequest,
  UpdateCommunityPostRequestSchema,
  USER_ROLE,
} from '@borsa/shared';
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
import type { Request } from 'express';
import { CheckPolicies, CurrentUser, Public, Roles } from '../../common/decorators/index.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { CommunityService } from './community.service.js';
import { CommunityPostOwnershipPolicy } from './policies/community-post-ownership.policy.js';

const AUTHENTICATED_POST_ROLES = [
  USER_ROLE.MEMBER,
  USER_ROLE.CONTRIBUTOR,
  USER_ROLE.BUSINESS_OWNER,
  USER_ROLE.MODERATOR,
  USER_ROLE.ADMIN,
] as const;

function extractCorrelationId(request: Request): string | null {
  const header = request.header('x-request-id');
  return header ? header.slice(0, 64) : null;
}

@ApiTags('community')
@Controller('community/posts')
export class CommunityController {
  public constructor(private readonly communityService: CommunityService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List published community posts with PII redacted' })
  public listPublished(
    @Query({ schema: ListCommunityPostsQuerySchema }) query: ListCommunityPostsQuery,
  ): Promise<PaginatedResult<CommunityPostPublicResponse>> {
    return this.communityService.listPublished(query);
  }

  @Get('mine')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List community posts authored by the authenticated user' })
  public listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: ListMyCommunityPostsQuerySchema }) query: ListMyCommunityPostsQuery,
  ): Promise<PaginatedResult<CommunityPostDetailResponse>> {
    return this.communityService.listMine(user, query);
  }

  @CheckPolicies(CommunityPostOwnershipPolicy)
  @Get('mine/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get unredacted community post details (author or moderation access)' })
  public getDetailById(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<CommunityPostDetailResponse> {
    return this.communityService.getDetailById(params.id);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a published community post with PII redacted' })
  public getPublishedById(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<CommunityPostPublicResponse> {
    return this.communityService.getPublishedById(params.id);
  }

  @Roles(...AUTHENTICATED_POST_ROLES)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a community post (small ad, memorial, or lost & found)' })
  public create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: CreateCommunityPostRequestSchema }) body: CreateCommunityPostRequest,
    @Req() request: Request,
  ): Promise<CommunityPostDetailResponse> {
    return this.communityService.create(user, body, extractCorrelationId(request));
  }

  @CheckPolicies(CommunityPostOwnershipPolicy)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a draft or rejected community post' })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: UpdateCommunityPostRequestSchema }) body: UpdateCommunityPostRequest,
    @Req() request: Request,
  ): Promise<CommunityPostDetailResponse> {
    return this.communityService.update(params.id, user, body, extractCorrelationId(request));
  }

  @CheckPolicies(CommunityPostOwnershipPolicy)
  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a draft or rejected community post for moderation review' })
  public submitForReview(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CommunityPostDetailResponse> {
    return this.communityService.submitForReview(params.id, user, extractCorrelationId(request));
  }

  @CheckPolicies(CommunityPostOwnershipPolicy)
  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Archive a community post' })
  public archive(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CommunityPostDetailResponse> {
    return this.communityService.archive(params.id, user, extractCorrelationId(request));
  }

  @CheckPolicies(CommunityPostOwnershipPolicy)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete a community post' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<DeleteCommunityPostResponse> {
    return this.communityService.deleteById(params.id, user, extractCorrelationId(request));
  }
}
