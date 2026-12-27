import { randomUUID } from 'node:crypto';
import {
  type AcceptInvitationRequest,
  type AuthResponse,
  type ChangePasswordRequest,
  type ChangePasswordResponse,
  type ForgotPasswordRequest,
  type ForgotPasswordResponse,
  type ResendVerificationResponse,
  type ResetPasswordRequest,
  type ResetPasswordResponse,
  USER_ACTION_TOKEN_PURPOSE,
  USER_STATUS,
  type VerifyEmailRequest,
  type VerifyEmailResponse,
} from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import {
  MAIL_PROVIDER_PORT,
  type MailProviderPort,
} from '../../common/ports/mail-provider.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import type { RequestMetadata } from './auth.dto.js';
import { AuthMapper } from './auth.mapper.js';
import { PasswordService } from './password.service.js';
import { UserActionTokenRepository } from './repositories/user-action-token.repository.js';
import { UserSessionRepository } from './repositories/user-session.repository.js';
import { UserRepository } from './repositories/user.repository.js';
import { TokenService } from './token.service.js';

@Injectable()
export class AuthCredentialsService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: UserSessionRepository,
    private readonly actionTokenRepository: UserActionTokenRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly config: AppConfigService,
    @Inject(MAIL_PROVIDER_PORT)
    private readonly mailProvider: MailProviderPort,
    private readonly authMapper: AuthMapper,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async changePassword(
    currentUser: AuthenticatedUser,
    dto: ChangePasswordRequest,
    correlationId: string | null = null,
  ): Promise<ChangePasswordResponse> {
    const user = await this.userRepository.findById(currentUser.id);
    if (!user) {
      throw new NotFoundException('User account not found.');
    }

    if (!user.passwordHash) {
      throw new BadRequestException('Password login is not configured for this account.');
    }

    const currentPasswordValid = await this.passwordService.verify(
      user.passwordHash,
      dto.currentPassword,
    );
    if (!currentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const newPasswordHash = await this.passwordService.hash(dto.newPassword);
    const now = new Date();

    const revokedOtherSessionsCount = await this.dataSource.transaction(async (manager) => {
      await this.userRepository.updatePasswordHash(user.id, newPasswordHash, manager);
      return this.sessionRepository.revokeAllOtherForUser(
        user.id,
        currentUser.sessionId,
        'password_changed',
        now,
        manager,
      );
    });

    await this.emitAudit({
      actorId: currentUser.id,
      actorRole: currentUser.role,
      action: DOMAIN_EVENT.USER_PASSWORD_CHANGED,
      targetType: 'user',
      targetId: user.id,
      correlationId,
      metadata: {
        revokedOtherSessionsCount,
      },
      occurredAt: now,
    });

    return {
      changed: true,
      revokedOtherSessionsCount,
    };
  }

  public async forgotPassword(
    dto: ForgotPasswordRequest,
    correlationId: string | null = null,
  ): Promise<ForgotPasswordResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user || user.status === USER_STATUS.SUSPENDED) {
      return { accepted: true };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.config.authPasswordResetTtlSeconds * 1000);
    const rawToken = this.tokenService.generateActionToken();
    const tokenHash = this.tokenService.hashActionToken(rawToken);

    await this.dataSource.transaction(async (manager) => {
      await this.actionTokenRepository.revokeActiveForUserAndPurpose(
        user.id,
        USER_ACTION_TOKEN_PURPOSE.PASSWORD_RESET,
        now,
        manager,
      );
      await this.actionTokenRepository.createAndSave(
        {
          userId: user.id,
          purpose: USER_ACTION_TOKEN_PURPOSE.PASSWORD_RESET,
          tokenHash,
          expiresAt,
        },
        manager,
      );
    });

    const resetUrl = `${this.config.authPublicBaseUrl.replace(/\/+$/, '')}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
    await this.mailProvider.sendMail({
      to: user.email,
      subject: 'Resetare parolă — Borșa.ro',
      text: `Ai solicitat resetarea parolei contului tău Borșa.ro. Folosește acest link: ${resetUrl}`,
      html: `<p>Ai solicitat resetarea parolei contului tău <strong>Borșa.ro</strong>.</p><p><a href="${resetUrl}">Resetează parola</a></p>`,
    });

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.USER_PASSWORD_RESET_REQUESTED,
      targetType: 'user',
      targetId: user.id,
      correlationId,
      metadata: {
        expiresAt: expiresAt.toISOString(),
      },
      occurredAt: now,
    });

    return { accepted: true };
  }

  public async resetPassword(
    dto: ResetPasswordRequest,
    correlationId: string | null = null,
  ): Promise<ResetPasswordResponse> {
    const tokenHash = this.tokenService.hashActionToken(dto.token);
    const existingToken = await this.actionTokenRepository.findByTokenHashAndPurpose(
      tokenHash,
      USER_ACTION_TOKEN_PURPOSE.PASSWORD_RESET,
    );

    const now = new Date();
    if (!existingToken) {
      throw new BadRequestException('Invalid password reset token.');
    }
    if (existingToken.usedAt !== null || existingToken.revokedAt !== null) {
      throw new ConflictException('Password reset token has already been used or revoked.');
    }
    if (existingToken.expiresAt <= now) {
      throw new BadRequestException('Password reset token has expired.');
    }
    if (!existingToken.user) {
      throw new NotFoundException('User account not found.');
    }
    if (existingToken.user.status === USER_STATUS.SUSPENDED) {
      throw new ForbiddenException('Account is suspended.');
    }

    const newPasswordHash = await this.passwordService.hash(dto.newPassword);
    const targetUser = existingToken.user;

    const revokedSessionsCount = await this.dataSource.transaction(async (manager) => {
      const marked = await this.actionTokenRepository.markUsed(existingToken.id, now, manager);
      if (!marked) {
        throw new ConflictException('Password reset token has already been used or revoked.');
      }

      await this.userRepository.updatePasswordHash(targetUser.id, newPasswordHash, manager);
      return this.sessionRepository.revokeAllForUser(targetUser.id, 'password_reset', now, manager);
    });

    await this.emitAudit({
      actorId: targetUser.id,
      actorRole: targetUser.role,
      action: DOMAIN_EVENT.USER_PASSWORD_RESET_COMPLETED,
      targetType: 'user',
      targetId: targetUser.id,
      correlationId,
      metadata: {
        revokedSessionsCount,
      },
      occurredAt: now,
    });

    return {
      reset: true,
      revokedSessionsCount,
    };
  }

  public async resendVerification(
    currentUser: AuthenticatedUser,
  ): Promise<ResendVerificationResponse> {
    const user = await this.userRepository.findById(currentUser.id);
    if (!user) {
      throw new NotFoundException('User account not found.');
    }
    if (user.emailVerifiedAt !== null) {
      throw new ConflictException('Email address is already verified.');
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.config.authEmailVerificationTtlSeconds * 1000);
    const rawToken = this.tokenService.generateActionToken();
    const tokenHash = this.tokenService.hashActionToken(rawToken);

    await this.dataSource.transaction(async (manager) => {
      await this.actionTokenRepository.revokeActiveForUserAndPurpose(
        user.id,
        USER_ACTION_TOKEN_PURPOSE.EMAIL_VERIFICATION,
        now,
        manager,
      );
      await this.actionTokenRepository.createAndSave(
        {
          userId: user.id,
          purpose: USER_ACTION_TOKEN_PURPOSE.EMAIL_VERIFICATION,
          tokenHash,
          expiresAt,
        },
        manager,
      );
    });

    const verifyUrl = `${this.config.authPublicBaseUrl.replace(/\/+$/, '')}/auth/verify-email?token=${encodeURIComponent(rawToken)}`;
    await this.mailProvider.sendMail({
      to: user.email,
      subject: 'Confirmă adresa de email — Borșa.ro',
      text: `Confirmă adresa ta de email pentru contul Borșa.ro accesând: ${verifyUrl}`,
      html: `<p>Confirmă adresa ta de email pentru contul <strong>Borșa.ro</strong>.</p><p><a href="${verifyUrl}">Confirmă emailul</a></p>`,
    });

    return { sent: true };
  }

  public async verifyEmail(
    dto: VerifyEmailRequest,
    correlationId: string | null = null,
  ): Promise<VerifyEmailResponse> {
    const tokenHash = this.tokenService.hashActionToken(dto.token);
    const now = new Date();

    const verifiedUser = await this.dataSource.transaction(async (manager) => {
      const token = await this.actionTokenRepository.findByTokenHashAndPurpose(
        tokenHash,
        USER_ACTION_TOKEN_PURPOSE.EMAIL_VERIFICATION,
        manager,
      );

      if (!token) {
        throw new BadRequestException('Invalid email verification token.');
      }
      if (token.usedAt !== null || token.revokedAt !== null) {
        throw new ConflictException('Email verification token has already been used or revoked.');
      }
      if (token.expiresAt <= now) {
        throw new BadRequestException('Email verification token has expired.');
      }
      if (!token.user) {
        throw new NotFoundException('User account not found.');
      }
      if (token.user.status === USER_STATUS.SUSPENDED) {
        throw new ForbiddenException('Account is suspended.');
      }

      const marked = await this.actionTokenRepository.markUsed(token.id, now, manager);
      if (!marked) {
        throw new ConflictException('Email verification token has already been used or revoked.');
      }

      const activatePending = token.user.status === USER_STATUS.PENDING_VERIFICATION;
      await this.userRepository.markEmailVerified(token.user.id, now, activatePending, manager);

      token.user.emailVerifiedAt = now;
      if (activatePending) {
        token.user.status = USER_STATUS.ACTIVE;
      }

      return token.user;
    });

    await this.emitAudit({
      actorId: verifiedUser.id,
      actorRole: verifiedUser.role,
      action: DOMAIN_EVENT.USER_EMAIL_VERIFIED,
      targetType: 'user',
      targetId: verifiedUser.id,
      correlationId,
      metadata: {
        viaInvitation: false,
      },
      occurredAt: now,
    });

    return {
      user: this.authMapper.toUserResponse(verifiedUser),
    };
  }

  public async acceptInvitation(
    dto: AcceptInvitationRequest,
    metadata: RequestMetadata,
  ): Promise<AuthResponse> {
    const tokenHash = this.tokenService.hashActionToken(dto.token);
    const existingToken = await this.actionTokenRepository.findByTokenHashAndPurpose(
      tokenHash,
      USER_ACTION_TOKEN_PURPOSE.ADMIN_INVITE,
    );

    const now = new Date();
    if (!existingToken) {
      throw new BadRequestException('Invalid invitation token.');
    }
    if (existingToken.usedAt !== null || existingToken.revokedAt !== null) {
      throw new ConflictException('Invitation token has already been used or revoked.');
    }
    if (existingToken.expiresAt <= now) {
      throw new BadRequestException('Invitation token has expired.');
    }
    if (!existingToken.user) {
      throw new NotFoundException('User account not found.');
    }
    if (existingToken.user.status === USER_STATUS.SUSPENDED) {
      throw new ForbiddenException('Account is suspended.');
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    const displayName = dto.displayName?.trim() || existingToken.user.displayName;
    const refreshToken = this.tokenService.generateRefreshToken();
    const refreshTokenHash = this.tokenService.hashRefreshToken(refreshToken);
    const refreshExpiresAt = new Date(
      now.getTime() + this.tokenService.refreshTokenTtlSeconds * 1000,
    );
    const familyId = randomUUID();
    const targetUser = existingToken.user;

    const sessionId = await this.dataSource.transaction(async (manager) => {
      const marked = await this.actionTokenRepository.markUsed(existingToken.id, now, manager);
      if (!marked) {
        throw new ConflictException('Invitation token has already been used or revoked.');
      }

      await this.userRepository.activateInvitedUser(
        targetUser.id,
        {
          passwordHash,
          displayName,
          verifiedAt: now,
        },
        manager,
      );

      const session = await this.sessionRepository.createAndSave(
        {
          userId: targetUser.id,
          familyId,
          tokenHash: refreshTokenHash,
          expiresAt: refreshExpiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
        manager,
      );

      targetUser.displayName = displayName;
      targetUser.emailVerifiedAt = now;
      targetUser.status = USER_STATUS.ACTIVE;
      targetUser.lastLoginAt = now;

      return session.id;
    });

    await this.emitAudit({
      actorId: targetUser.id,
      actorRole: targetUser.role,
      action: DOMAIN_EVENT.USER_EMAIL_VERIFIED,
      targetType: 'user',
      targetId: targetUser.id,
      correlationId: metadata.correlationId ?? null,
      metadata: {
        viaInvitation: true,
      },
      occurredAt: now,
    });

    const accessToken = await this.tokenService.signAccessToken({
      userId: targetUser.id,
      email: targetUser.email,
      role: targetUser.role,
      sessionId,
    });

    return {
      user: this.authMapper.toUserResponse(targetUser),
      tokens: {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresInSeconds: this.tokenService.accessTokenTtlSeconds,
      },
    };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
