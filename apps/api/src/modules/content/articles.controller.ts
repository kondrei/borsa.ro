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
import { ArticlesService } from './articles.service.js';
import {
  type ArticleLocaleQuery,
  ArticleLocaleQuerySchema,
  type ArticleResponse,
  type ArticleSlugResolutionResponse,
  type CreateArticleRequest,
  CreateArticleRequestSchema,
  type IdParam,
  IdParamSchema,
  type ListArticlesQuery,
  ListArticlesQuerySchema,
  type ManageListArticlesQuery,
  ManageListArticlesQuerySchema,
  type PaginatedResult,
  type SlugParam,
  SlugParamSchema,
  type TransitionArticleStatusRequest,
  TransitionArticleStatusRequestSchema,
  type UpdateArticleRequest,
  UpdateArticleRequestSchema,
} from './content.dto.js';
import { ArticleOwnershipPolicy } from './policies/article-ownership.policy.js';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  public constructor(private readonly articlesService: ArticlesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List published articles with pagination and locale fallback' })
  public listPublished(
    @Query({ schema: ListArticlesQuerySchema }) query: ListArticlesQuery,
  ): Promise<PaginatedResult<ArticleResponse>> {
    return this.articlesService.listPublished(query);
  }

  @Public()
  @Get('by-slug/:slug')
  @ApiOperation({
    summary: 'Resolve a published article by slug (with locale fallback or 301 redirect metadata)',
  })
  public resolveBySlug(
    @Param({ schema: SlugParamSchema }) params: SlugParam,
    @Query({ schema: ArticleLocaleQuerySchema }) query: ArticleLocaleQuery,
  ): Promise<ArticleSlugResolutionResponse> {
    return this.articlesService.resolvePublishedBySlug(params.slug, query.locale);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List all articles across statuses with search and taxonomy filters (moderator/admin)',
  })
  public listManage(
    @Query({ schema: ManageListArticlesQuerySchema }) query: ManageListArticlesQuery,
  ): Promise<PaginatedResult<ArticleResponse>> {
    return this.articlesService.listAll(query);
  }

  @Roles(...ROLE_GROUPS.EDITORIAL)
  @CheckPolicies(ArticleOwnershipPolicy)
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get an article by ID (editorial access for author/moderator/admin)' })
  public getById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Query({ schema: ArticleLocaleQuerySchema }) query: ArticleLocaleQuery,
  ): Promise<ArticleResponse> {
    return this.articlesService.getById(params.id, query.locale);
  }

  @Roles(...ROLE_GROUPS.EDITORIAL)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new draft article with translations' })
  public create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: CreateArticleRequestSchema }) body: CreateArticleRequest,
  ): Promise<ArticleResponse> {
    return this.articlesService.create(user, body);
  }

  @Roles(...ROLE_GROUPS.EDITORIAL)
  @CheckPolicies(ArticleOwnershipPolicy)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an article and record slug redirect if slug changed' })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdateArticleRequestSchema }) body: UpdateArticleRequest,
  ): Promise<ArticleResponse> {
    return this.articlesService.update(params.id, body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Transition article status (draft -> published -> archived)' })
  public transitionStatus(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: TransitionArticleStatusRequestSchema }) body: TransitionArticleStatusRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<ArticleResponse> {
    return this.articlesService.transitionStatus(
      params.id,
      body,
      user,
      extractCorrelationId(request),
    );
  }

  @Roles(...ROLE_GROUPS.EDITORIAL)
  @CheckPolicies(ArticleOwnershipPolicy)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete an article' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<{ readonly deleted: true; readonly id: number }> {
    return this.articlesService.deleteById(params.id, user, extractCorrelationId(request));
  }
}
