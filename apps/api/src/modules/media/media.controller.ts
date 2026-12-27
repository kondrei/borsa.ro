import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CheckPolicies, CurrentUser } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import {
  type ConfirmMediaUploadRequest,
  ConfirmMediaUploadRequestSchema,
  type CreatePresignedUploadRequest,
  CreatePresignedUploadRequestSchema,
  type DeleteMediaAssetResponse,
  type IdParam,
  IdParamSchema,
  type MediaAssetResponse,
  type PresignedUploadResponse,
} from './media.dto.js';
import { MediaService } from './media.service.js';
import { MediaAssetOwnershipPolicy } from './policies/media-asset-ownership.policy.js';

@ApiTags('media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  public constructor(private readonly mediaService: MediaService) {}

  @Post('presign')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generate a presigned upload URL for a new media asset' })
  public createPresignedUpload(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: CreatePresignedUploadRequestSchema }) body: CreatePresignedUploadRequest,
  ): Promise<PresignedUploadResponse> {
    return this.mediaService.createPresignedUpload(user, body);
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @CheckPolicies(MediaAssetOwnershipPolicy)
  @ApiOperation({ summary: 'Confirm that a presigned media upload completed' })
  public confirmUpload(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: ConfirmMediaUploadRequestSchema }) body: ConfirmMediaUploadRequest,
  ): Promise<MediaAssetResponse> {
    return this.mediaService.confirmUpload(params.id, body);
  }

  @Get(':id')
  @CheckPolicies(MediaAssetOwnershipPolicy)
  @ApiOperation({ summary: 'Get media asset metadata owned by caller (or moderator/admin)' })
  public getById(@Param({ schema: IdParamSchema }) params: IdParam): Promise<MediaAssetResponse> {
    return this.mediaService.getById(params.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @CheckPolicies(MediaAssetOwnershipPolicy)
  @ApiOperation({ summary: 'Soft-delete a media asset and remove its storage object' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<DeleteMediaAssetResponse> {
    return this.mediaService.deleteById(params.id, user, extractCorrelationId(request));
  }
}
