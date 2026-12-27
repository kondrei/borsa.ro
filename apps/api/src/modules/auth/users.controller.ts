import {
  type AuthUserResponse,
  type UpdateProfileRequest,
  UpdateProfileRequestSchema,
} from '@borsa/shared';
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
  public constructor(private readonly usersService: UsersService) {}

  @SkipThrottle({ auth: true })
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the authenticated user profile' })
  public getMe(@CurrentUser() user: AuthenticatedUser): Promise<AuthUserResponse> {
    return this.usersService.getMe(user);
  }

  @SkipThrottle({ auth: true })
  @Patch('me')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update safe self-service profile fields for the authenticated user' })
  public updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: UpdateProfileRequestSchema }) body: UpdateProfileRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<AuthUserResponse> {
    return this.usersService.updateMe(user, body, extractCorrelationId(request));
  }
}
