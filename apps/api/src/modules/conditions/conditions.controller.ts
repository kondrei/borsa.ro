import { ROLE_GROUPS } from '@borsa/shared';
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public, Roles } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import {
  type ConditionKindParam,
  ConditionKindParamSchema,
  type ConditionOverviewResponse,
  type ConditionSnapshotResponse,
  type OverrideConditionRequest,
  OverrideConditionRequestSchema,
  type RefreshConditionsRequest,
  RefreshConditionsRequestSchema,
} from './conditions.dto.js';
import { ConditionsService } from './conditions.service.js';

@ApiTags('conditions')
@Controller('conditions')
export class ConditionsController {
  public constructor(private readonly conditionsService: ConditionsService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({
    summary:
      'Get live Borșa conditions overview (weather, snow, Pasul Prislop road) with stale fallback',
  })
  public getOverview(): Promise<ConditionOverviewResponse> {
    return this.conditionsService.getOverview();
  }

  @Public()
  @Get(':kind')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({ summary: 'Get a single live condition snapshot by kind with stale fallback' })
  public getByKind(
    @Param({ schema: ConditionKindParamSchema }) params: ConditionKindParam,
  ): Promise<ConditionSnapshotResponse> {
    return this.conditionsService.getByKind(params.kind);
  }

  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Manually trigger upstream refresh for live conditions (admin only)' })
  public refresh(
    @Body({ schema: RefreshConditionsRequestSchema }) body: RefreshConditionsRequest,
  ): Promise<ConditionOverviewResponse> {
    return this.conditionsService.refreshAll(body);
  }

  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Put(':kind/override')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set an admin manual override for a live condition kind' })
  public setManualOverride(
    @Param({ schema: ConditionKindParamSchema }) params: ConditionKindParam,
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: OverrideConditionRequestSchema }) body: OverrideConditionRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<ConditionSnapshotResponse> {
    return this.conditionsService.setManualOverride(
      params.kind,
      user,
      body,
      new Date(),
      extractCorrelationId(request),
    );
  }

  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Delete(':kind/override')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Clear an admin manual override and refresh from upstream' })
  public clearManualOverride(
    @Param({ schema: ConditionKindParamSchema }) params: ConditionKindParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<ConditionSnapshotResponse> {
    return this.conditionsService.clearManualOverride(
      params.kind,
      user,
      new Date(),
      extractCorrelationId(request),
    );
  }
}
