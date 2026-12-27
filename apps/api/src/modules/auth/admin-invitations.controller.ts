import {
  type CreateAdminInvitationRequest,
  CreateAdminInvitationRequestSchema,
  type CreateAdminInvitationResponse,
  ROLE_GROUPS,
} from '@borsa/shared';
import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { CurrentUser, Roles } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AdminUsersService } from './admin-users.service.js';

@ApiTags('admin-invitations')
@Controller('admin/invitations')
export class AdminInvitationsController {
  public constructor(private readonly adminUsersService: AdminUsersService) {}

  @SkipThrottle({ auth: true })
  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Create a hashed single-use admin invitation and dispatch onboarding email (admin only)',
  })
  public createInvitation(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: CreateAdminInvitationRequestSchema }) body: CreateAdminInvitationRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<CreateAdminInvitationResponse> {
    return this.adminUsersService.createInvitation(actor, body, extractCorrelationId(request));
  }
}
