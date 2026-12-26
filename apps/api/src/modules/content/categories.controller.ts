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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/index.js';
import { CategoriesService } from './categories.service.js';
import {
  type CategoryListResponse,
  type CategoryResponse,
  type CreateCategoryRequest,
  CreateCategoryRequestSchema,
  type IdParam,
  IdParamSchema,
  type UpdateCategoryRequest,
  UpdateCategoryRequestSchema,
} from './content.dto.js';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  public constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all active content categories' })
  public list(): Promise<CategoryListResponse> {
    return this.categoriesService.list();
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a content category' })
  public create(
    @Body({ schema: CreateCategoryRequestSchema }) body: CreateCategoryRequest,
  ): Promise<CategoryResponse> {
    return this.categoriesService.create(body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a content category' })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdateCategoryRequestSchema }) body: UpdateCategoryRequest,
  ): Promise<CategoryResponse> {
    return this.categoriesService.update(params.id, body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete a content category' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<{ readonly deleted: true; readonly id: number }> {
    return this.categoriesService.deleteById(params.id);
  }
}
