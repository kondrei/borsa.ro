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
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CheckPolicies, CurrentUser, Public } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import {
  type AcceptInvitationRequest,
  AcceptInvitationRequestSchema,
  type AuthResponse,
  type AuthSessionListResponse,
  type AuthUserResponse,
  type ChangePasswordRequest,
  ChangePasswordRequestSchema,
  type ChangePasswordResponse,
  type ForgotPasswordRequest,
  ForgotPasswordRequestSchema,
  type ForgotPasswordResponse,
  type LoginRequest,
  LoginRequestSchema,
  type LogoutRequest,
  LogoutRequestSchema,
  type LogoutResponse,
  type OAuthCallbackRequest,
  OAuthCallbackRequestSchema,
  type OAuthLinkRequest,
  OAuthLinkRequestSchema,
  type OAuthProviderParam,
  OAuthProviderParamSchema,
  type OAuthProviderStatusResponse,
  type RefreshTokenRequest,
  RefreshTokenRequestSchema,
  type RegisterRequest,
  RegisterRequestSchema,
  type RequestMetadata,
  type ResendVerificationResponse,
  type ResetPasswordRequest,
  ResetPasswordRequestSchema,
  type ResetPasswordResponse,
  type RevokeSessionParam,
  RevokeSessionParamSchema,
  type VerifyEmailRequest,
  VerifyEmailRequestSchema,
  type VerifyEmailResponse,
} from './auth.dto.js';
import { AuthCredentialsService } from './auth-credentials.service.js';
import { AuthService } from './auth.service.js';
import { SessionOwnershipPolicy } from './policies/session-ownership.policy.js';

function extractRequestMetadata(request: RequestWithCorrelationId): RequestMetadata {
  const forwardedIp = request.ips[0];
  const rawIp = forwardedIp ?? request.ip ?? request.socket.remoteAddress ?? null;
  const rawUserAgent = request.header('user-agent') ?? null;

  return {
    ipAddress: rawIp ? rawIp.slice(0, 64) : null,
    userAgent: rawUserAgent ? rawUserAgent.slice(0, 512) : null,
    correlationId: extractCorrelationId(request),
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  public constructor(
    private readonly authService: AuthService,
    private readonly authCredentialsService: AuthCredentialsService,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new member account' })
  public register(
    @Body({ schema: RegisterRequestSchema }) body: RegisterRequest,
    @Req() request: Request,
  ): Promise<AuthResponse> {
    return this.authService.register(body, extractRequestMetadata(request));
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email and password' })
  public login(
    @Body({ schema: LoginRequestSchema }) body: LoginRequest,
    @Req() request: Request,
  ): Promise<AuthResponse> {
    return this.authService.login(body, extractRequestMetadata(request));
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh token pair' })
  public refresh(
    @Body({ schema: RefreshTokenRequestSchema }) body: RefreshTokenRequest,
    @Req() request: Request,
  ): Promise<AuthResponse> {
    return this.authService.refresh(body, extractRequestMetadata(request));
  }

  @SkipThrottle({ auth: true })
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke a single refresh token session' })
  public logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: LogoutRequestSchema }) body: LogoutRequest,
  ): Promise<LogoutResponse> {
    return this.authService.logout(user, body);
  }

  @SkipThrottle({ auth: true })
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke all active sessions for the current user' })
  public logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<LogoutResponse> {
    return this.authService.logoutAll(user, extractCorrelationId(request));
  }

  @SkipThrottle({ auth: true })
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated user profile' })
  public me(@CurrentUser() user: AuthenticatedUser): Promise<AuthUserResponse> {
    return this.authService.getProfile(user);
  }

  @SkipThrottle({ auth: true })
  @Get('sessions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List active sessions for the authenticated user' })
  public listSessions(@CurrentUser() user: AuthenticatedUser): Promise<AuthSessionListResponse> {
    return this.authService.listSessions(user);
  }

  @SkipThrottle({ auth: true })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @CheckPolicies(SessionOwnershipPolicy)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke a specific session owned by the user (or admin)' })
  public revokeSession(
    @Param({ schema: RevokeSessionParamSchema }) params: RevokeSessionParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<LogoutResponse> {
    return this.authService.revokeSession(params.sessionId, user, extractCorrelationId(request));
  }

  @Public()
  @SkipThrottle({ auth: true })
  @Get('oauth/:provider/status')
  @ApiOperation({ summary: 'Check whether an OAuth provider strategy is configured' })
  public oauthStatus(
    @Param({ schema: OAuthProviderParamSchema }) params: OAuthProviderParam,
  ): OAuthProviderStatusResponse {
    return this.authService.getOAuthProviderStatus(params.provider);
  }

  @Public()
  @Post('oauth/:provider/callback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'OAuth provider callback stub (Google / Facebook)' })
  public oauthCallback(
    @Param({ schema: OAuthProviderParamSchema }) params: OAuthProviderParam,
    @Body({ schema: OAuthCallbackRequestSchema }) body: OAuthCallbackRequest,
    @Req() request: Request,
  ): Promise<AuthResponse> {
    return this.authService.handleOAuthCallback(
      params.provider,
      body,
      extractRequestMetadata(request),
    );
  }

  @SkipThrottle({ auth: true })
  @Post('oauth/:provider/link')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Link an external OAuth provider account stub' })
  public oauthLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param({ schema: OAuthProviderParamSchema }) params: OAuthProviderParam,
    @Body({ schema: OAuthLinkRequestSchema }) body: OAuthLinkRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<OAuthProviderStatusResponse> {
    return this.authService.linkOAuthAccount(
      user,
      params.provider,
      body,
      extractCorrelationId(request),
    );
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Change current password and revoke all other active sessions transactionally',
  })
  public changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: ChangePasswordRequestSchema }) body: ChangePasswordRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<ChangePasswordResponse> {
    return this.authCredentialsService.changePassword(user, body, extractCorrelationId(request));
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request a single-use password reset email (enumeration-safe)',
  })
  public forgotPassword(
    @Body({ schema: ForgotPasswordRequestSchema }) body: ForgotPasswordRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<ForgotPasswordResponse> {
    return this.authCredentialsService.forgotPassword(body, extractCorrelationId(request));
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset password using a single-use token and revoke all active sessions',
  })
  public resetPassword(
    @Body({ schema: ResetPasswordRequestSchema }) body: ResetPasswordRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<ResetPasswordResponse> {
    return this.authCredentialsService.resetPassword(body, extractCorrelationId(request));
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify account email address using a single-use token' })
  public verifyEmail(
    @Body({ schema: VerifyEmailRequestSchema }) body: VerifyEmailRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<VerifyEmailResponse> {
    return this.authCredentialsService.verifyEmail(body, extractCorrelationId(request));
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Re-issue an email verification token for the authenticated user' })
  public resendVerification(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ResendVerificationResponse> {
    return this.authCredentialsService.resendVerification(user);
  }

  @Public()
  @Post('accept-invitation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept an admin invitation token and activate the account' })
  public acceptInvitation(
    @Body({ schema: AcceptInvitationRequestSchema }) body: AcceptInvitationRequest,
    @Req() request: Request,
  ): Promise<AuthResponse> {
    return this.authCredentialsService.acceptInvitation(body, extractRequestMetadata(request));
  }
}
