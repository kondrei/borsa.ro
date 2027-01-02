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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/index.js';
import {
  type CreatePlaceRequest,
  CreatePlaceRequestSchema,
  type DeleteDirectoryResourceResponse,
  type DirectoryLocaleQuery,
  DirectoryLocaleQuerySchema,
  type IdParam,
  IdParamSchema,
  type ListPlacesQuery,
  ListPlacesQuerySchema,
  type ManageListPlacesQuery,
  ManageListPlacesQuerySchema,
  type PaginatedResult,
  type PlaceResponse,
  type SlugParam,
  SlugParamSchema,
  type UpdatePlaceRequest,
  UpdatePlaceRequestSchema,
} from './directory.dto.js';
import { PlacesService } from './places.service.js';

@ApiTags('places')
@Controller('places')
export class PlacesController {
  public constructor(private readonly placesService: PlacesService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List published places with category, locale, and bounding-box map filters',
  })
  public listPublished(
    @Query({ schema: ListPlacesQuerySchema }) query: ListPlacesQuery,
  ): Promise<PaginatedResult<PlaceResponse>> {
    return this.placesService.listPublished(query);
  }

  @Public()
  @Get('by-slug/:slug')
  @ApiOperation({ summary: 'Get a published place by slug with locale fallback' })
  public getPublishedBySlug(
    @Param({ schema: SlugParamSchema }) params: SlugParam,
    @Query({ schema: DirectoryLocaleQuerySchema }) query: DirectoryLocaleQuery,
  ): Promise<PlaceResponse> {
    return this.placesService.getPublishedBySlug(params.slug, query.locale);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'List all map places including unpublished records with search filter (moderator/admin)',
  })
  public listManage(
    @Query({ schema: ManageListPlacesQuerySchema }) query: ManageListPlacesQuery,
  ): Promise<PaginatedResult<PlaceResponse>> {
    return this.placesService.listAll(query);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a place by ID (moderation access)' })
  public getById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Query({ schema: DirectoryLocaleQuerySchema }) query: DirectoryLocaleQuery,
  ): Promise<PlaceResponse> {
    return this.placesService.getById(params.id, query.locale);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a map place / point of interest' })
  public create(
    @Body({ schema: CreatePlaceRequestSchema }) body: CreatePlaceRequest,
  ): Promise<PlaceResponse> {
    return this.placesService.create(body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a map place' })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdatePlaceRequestSchema }) body: UpdatePlaceRequest,
  ): Promise<PlaceResponse> {
    return this.placesService.update(params.id, body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete a map place' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<DeleteDirectoryResourceResponse> {
    return this.placesService.deleteById(params.id);
  }
}
