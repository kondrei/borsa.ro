import {
  type IdParam,
  IdParamSchema,
  ROLE_GROUPS,
  type UpdateUserRoleRequest,
  UpdateUserRoleRequestSchema,
  type UpdateUserRoleResponse,
} from '@borsa/shared';
import { Body, Controller, HttpCode, HttpStatus, Param, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Roles } from '../../common/decorators/index.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AdminUsersService } from './admin-users.service.js';

function extractCorrelationId(request: Request): string | null {
  const header = request.header('x-request-id');
  return header ? header.slice(0, 64) : null;
}

@ApiTags('admin-users')
@Controller('admin/users')
export class AdminUsersController {
  public constructor(private readonly adminUsersService: AdminUsersService) {}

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
    @Req() request: Request,
  ): Promise<UpdateUserRoleResponse> {
    return this.adminUsersService.updateUserRole(
      params.id,
      actor,
      body,
      extractCorrelationId(request),
    );
  }
}
