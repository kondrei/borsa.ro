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
import {
  type CreateTagRequest,
  CreateTagRequestSchema,
  type IdParam,
  IdParamSchema,
  type TagListResponse,
  type TagResponse,
  type UpdateTagRequest,
  UpdateTagRequestSchema,
} from './content.dto.js';
import { TagsService } from './tags.service.js';

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  public constructor(private readonly tagsService: TagsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all active content tags' })
  public list(): Promise<TagListResponse> {
    return this.tagsService.list();
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a content tag' })
  public create(
    @Body({ schema: CreateTagRequestSchema }) body: CreateTagRequest,
  ): Promise<TagResponse> {
    return this.tagsService.create(body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a content tag' })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdateTagRequestSchema }) body: UpdateTagRequest,
  ): Promise<TagResponse> {
    return this.tagsService.update(params.id, body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete a content tag' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<{ readonly deleted: true; readonly id: string }> {
    return this.tagsService.deleteById(params.id);
  }
}
