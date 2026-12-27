import {
  type AuthUserResponse,
  type IdParam,
  IdParamSchema,
  type ListAdminUsersQuery,
  ListAdminUsersQuerySchema,
  type PaginatedResult,
  ROLE_GROUPS,
  type UpdateUserRoleRequest,
  UpdateUserRoleRequestSchema,
  type UpdateUserRoleResponse,
  type UpdateUserStatusRequest,
  UpdateUserStatusRequestSchema,
  type UpdateUserStatusResponse,
} from '@borsa/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { CurrentUser, Roles } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AdminUsersService } from './admin-users.service.js';

@ApiTags('admin-users')
@Controller('admin/users')
export class AdminUsersController {
  public constructor(private readonly adminUsersService: AdminUsersService) {}

  @SkipThrottle({ auth: true })
  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List users with role, status, and search filters (admin only)' })
  public listUsers(
    @Query({ schema: ListAdminUsersQuerySchema }) query: ListAdminUsersQuery,
  ): Promise<PaginatedResult<AuthUserResponse>> {
    return this.adminUsersService.listUsers(query);
  }

  @SkipThrottle({ auth: true })
  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Patch(':id/role')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update a user role, revoke active sessions, and emit an audit log event (admin only)',
  })
  public updateRole(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: UpdateUserRoleRequestSchema }) body: UpdateUserRoleRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<UpdateUserRoleResponse> {
    return this.adminUsersService.updateUserRole(
      params.id,
      actor,
      body,
      extractCorrelationId(request),
    );
  }

  @SkipThrottle({ auth: true })
  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Transition a user status (active/suspended), revoke active sessions on suspend, and emit an audit log event (admin only)',
  })
  public updateStatus(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: UpdateUserStatusRequestSchema }) body: UpdateUserStatusRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<UpdateUserStatusResponse> {
    return this.adminUsersService.updateUserStatus(
      params.id,
      actor,
      body,
      extractCorrelationId(request),
    );
  }
}
