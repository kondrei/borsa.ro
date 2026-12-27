import { randomUUID } from 'node:crypto';
import { USER_ROLE, USER_STATUS } from '@borsa/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import type {
  AuthResponse,
  AuthSessionListResponse,
  AuthUserResponse,
  LoginRequest,
  LogoutRequest,
  LogoutResponse,
  OAuthCallbackRequest,
  OAuthLinkRequest,
  OAuthProvider,
  OAuthProviderStatusResponse,
  RefreshTokenRequest,
  RegisterRequest,
  RequestMetadata,
} from './auth.dto.js';
import { AuthMapper } from './auth.mapper.js';
import type { UserEntity } from './entities/user.entity.js';
import { OAuthStrategyRegistry } from './oauth/oauth-strategy.registry.js';
import { PasswordService } from './password.service.js';
import { OAuthAccountRepository } from './repositories/oauth-account.repository.js';
import { UserSessionRepository } from './repositories/user-session.repository.js';
import { UserRepository } from './repositories/user.repository.js';
import { TokenService } from './token.service.js';

type RefreshTransactionResult =
  | { readonly status: 'invalid' }
  | { readonly status: 'expired' }
  | {
      readonly status: 'reused';
      readonly userId: number;
      readonly userRole: UserEntity['role'];
      readonly sessionId: number;
      readonly familyId: string;
    }
  | { readonly status: 'suspended' }
  | {
      readonly status: 'ok';
      readonly user: UserEntity;
      readonly newSessionId: number;
      readonly newRefreshToken: string;
    };

@Injectable()
export class AuthService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: UserSessionRepository,
    private readonly oauthAccountRepository: OAuthAccountRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly authMapper: AuthMapper,
    private readonly oauthRegistry: OAuthStrategyRegistry,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async register(dto: RegisterRequest, metadata: RequestMetadata): Promise<AuthResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const alreadyExists = await this.userRepository.existsByEmail(normalizedEmail);
    if (alreadyExists) {
      throw new ConflictException('An account with this email address already exists.');
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    const now = new Date();
    const expiresAt = this.computeRefreshExpiry(now);
    const refreshToken = this.tokenService.generateRefreshToken();
    const tokenHash = this.tokenService.hashRefreshToken(refreshToken);
    const familyId = randomUUID();

    const { user, sessionId } = await this.dataSource.transaction(async (manager) => {
      const createdUser = await this.userRepository.createAndSave(
        {
          email: normalizedEmail,
          passwordHash,
          displayName: dto.displayName,
          role: USER_ROLE.MEMBER,
          status: USER_STATUS.ACTIVE,
        },
        manager,
      );

      const session = await this.sessionRepository.createAndSave(
        {
          userId: createdUser.id,
          familyId,
          tokenHash,
          expiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
        manager,
      );

      return { user: createdUser, sessionId: session.id };
    });

    const accessToken = await this.tokenService.signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    });

    return {
      user: this.authMapper.toUserResponse(user),
      tokens: {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresInSeconds: this.tokenService.accessTokenTtlSeconds,
      },
    };
  }

  public async login(dto: LoginRequest, metadata: RequestMetadata): Promise<AuthResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isPasswordValid = await this.passwordService.verify(user.passwordHash, dto.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.status === USER_STATUS.SUSPENDED) {
      throw new ForbiddenException('This account is suspended.');
    }

    const now = new Date();
    const expiresAt = this.computeRefreshExpiry(now);
    const refreshToken = this.tokenService.generateRefreshToken();
    const tokenHash = this.tokenService.hashRefreshToken(refreshToken);
    const familyId = randomUUID();

    const sessionId = await this.dataSource.transaction(async (manager) => {
      await this.userRepository.recordLastLogin(user.id, now, manager);

      const session = await this.sessionRepository.createAndSave(
        {
          userId: user.id,
          familyId,
          tokenHash,
          expiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
        manager,
      );

      return session.id;
    });

    user.lastLoginAt = now;

    const accessToken = await this.tokenService.signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    });

    return {
      user: this.authMapper.toUserResponse(user),
      tokens: {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresInSeconds: this.tokenService.accessTokenTtlSeconds,
      },
    };
  }

  public async refresh(dto: RefreshTokenRequest, metadata: RequestMetadata): Promise<AuthResponse> {
    const candidateHash = this.tokenService.hashRefreshToken(dto.refreshToken);
    const now = new Date();
    const nextExpiresAt = this.computeRefreshExpiry(now);
    const newRefreshToken = this.tokenService.generateRefreshToken();
    const newTokenHash = this.tokenService.hashRefreshToken(newRefreshToken);

    const outcome: RefreshTransactionResult = await this.dataSource.transaction(async (manager) => {
      const existingSession = await this.sessionRepository.findByTokenHash(candidateHash, manager);

      if (
        !existingSession ||
        !existingSession.user ||
        !this.tokenService.compareTokenHashes(existingSession.tokenHash, candidateHash)
      ) {
        return { status: 'invalid' };
      }

      if (existingSession.revokedAt !== null) {
        await this.sessionRepository.revokeFamily(
          existingSession.familyId,
          'reuse_detected',
          now,
          manager,
        );
        return {
          status: 'reused',
          userId: existingSession.userId,
          userRole: existingSession.user.role,
          sessionId: existingSession.id,
          familyId: existingSession.familyId,
        };
      }

      if (existingSession.expiresAt.getTime() <= now.getTime()) {
        await this.sessionRepository.revokeById(existingSession.id, 'revoked', now, manager);
        return { status: 'expired' };
      }

      if (existingSession.user.status === USER_STATUS.SUSPENDED) {
        await this.sessionRepository.revokeFamily(
          existingSession.familyId,
          'revoked',
          now,
          manager,
        );
        return { status: 'suspended' };
      }

      const replacementSession = await this.sessionRepository.createAndSave(
        {
          userId: existingSession.userId,
          familyId: existingSession.familyId,
          tokenHash: newTokenHash,
          expiresAt: nextExpiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
        manager,
      );

      const markedRotated = await this.sessionRepository.markRotated(
        existingSession.id,
        replacementSession.id,
        now,
        manager,
      );

      if (!markedRotated) {
        await this.sessionRepository.revokeFamily(
          existingSession.familyId,
          'reuse_detected',
          now,
          manager,
        );
        return {
          status: 'reused',
          userId: existingSession.userId,
          userRole: existingSession.user.role,
          sessionId: existingSession.id,
          familyId: existingSession.familyId,
        };
      }

      return {
        status: 'ok',
        user: existingSession.user,
        newSessionId: replacementSession.id,
        newRefreshToken,
      };
    });

    switch (outcome.status) {
      case 'invalid':
        throw new UnauthorizedException('Invalid refresh token.');
      case 'expired':
        throw new UnauthorizedException('Refresh token has expired.');
      case 'reused':
        await this.emitAudit({
          actorId: outcome.userId,
          actorRole: outcome.userRole,
          action: DOMAIN_EVENT.AUTH_REFRESH_REUSE_DETECTED,
          targetType: 'user_session',
          targetId: outcome.sessionId,
          correlationId: metadata.correlationId ?? null,
          metadata: {
            familyId: outcome.familyId,
            revokedReason: 'reuse_detected',
          },
          occurredAt: now,
        });
        throw new UnauthorizedException(
          'Refresh token reuse detected. Session family has been revoked.',
        );
      case 'suspended':
        throw new ForbiddenException('This account is suspended.');
      case 'ok': {
        const accessToken = await this.tokenService.signAccessToken({
          userId: outcome.user.id,
          email: outcome.user.email,
          role: outcome.user.role,
          sessionId: outcome.newSessionId,
        });

        return {
          user: this.authMapper.toUserResponse(outcome.user),
          tokens: {
            accessToken,
            refreshToken: outcome.newRefreshToken,
            tokenType: 'Bearer',
            expiresInSeconds: this.tokenService.accessTokenTtlSeconds,
          },
        };
      }
    }
  }

  public async logout(currentUser: AuthenticatedUser, dto: LogoutRequest): Promise<LogoutResponse> {
    const candidateHash = this.tokenService.hashRefreshToken(dto.refreshToken);
    const now = new Date();

    const revokedCount = await this.dataSource.transaction(async (manager) => {
      const session = await this.sessionRepository.findByTokenHash(candidateHash, manager);
      if (!session || session.userId !== currentUser.id) {
        return 0;
      }

      return this.sessionRepository.revokeById(session.id, 'logout', now, manager);
    });

    return { revokedCount };
  }

  public async logoutAll(
    currentUser: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<LogoutResponse> {
    const now = new Date();
    const revokedCount = await this.dataSource.transaction(async (manager) =>
      this.sessionRepository.revokeAllForUser(currentUser.id, 'logout_all', now, manager),
    );

    if (revokedCount > 0) {
      await this.emitAudit({
        actorId: currentUser.id,
        actorRole: currentUser.role,
        action: DOMAIN_EVENT.AUTH_SESSIONS_REVOKED_ALL,
        targetType: 'user',
        targetId: currentUser.id,
        correlationId,
        metadata: { revokedCount },
        occurredAt: now,
      });
    }

    return { revokedCount };
  }

  public async getProfile(currentUser: AuthenticatedUser): Promise<AuthUserResponse> {
    const user = await this.userRepository.findById(currentUser.id);
    if (!user) {
      throw new NotFoundException('User account not found.');
    }
    return this.authMapper.toUserResponse(user);
  }

  public async listSessions(currentUser: AuthenticatedUser): Promise<AuthSessionListResponse> {
    const sessions = await this.sessionRepository.findActiveByUserId(currentUser.id, new Date());
    return {
      sessions: sessions.map((session) =>
        this.authMapper.toSessionResponse(session, currentUser.sessionId),
      ),
    };
  }

  public async revokeSession(
    sessionId: number,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<LogoutResponse> {
    const now = new Date();
    const revokedCount = await this.dataSource.transaction(async (manager) =>
      this.sessionRepository.revokeById(sessionId, 'revoked', now, manager),
    );

    if (revokedCount > 0) {
      await this.emitAudit({
        actorId: actor.id,
        actorRole: actor.role,
        action: DOMAIN_EVENT.AUTH_SESSION_REVOKED,
        targetType: 'user_session',
        targetId: sessionId,
        correlationId,
        metadata: { revokedCount },
        occurredAt: now,
      });
    }

    return { revokedCount };
  }

  public getOAuthProviderStatus(provider: OAuthProvider): OAuthProviderStatusResponse {
    const strategy = this.oauthRegistry.getStrategy(provider);
    return {
      provider: strategy.provider,
      configured: strategy.isConfigured(),
    };
  }

  public async handleOAuthCallback(
    provider: OAuthProvider,
    dto: OAuthCallbackRequest,
    metadata: RequestMetadata,
  ): Promise<AuthResponse> {
    const strategy = this.oauthRegistry.getStrategy(provider);
    const profile = await strategy.exchangeCode({
      code: dto.code,
      state: dto.state,
      redirectUri: dto.redirectUri,
    });

    const now = new Date();
    const expiresAt = this.computeRefreshExpiry(now);
    const refreshToken = this.tokenService.generateRefreshToken();
    const tokenHash = this.tokenService.hashRefreshToken(refreshToken);
    const familyId = randomUUID();

    const { user, sessionId } = await this.dataSource.transaction(async (manager) => {
      const linked = await this.oauthAccountRepository.findByProviderSubject(
        profile.provider,
        profile.providerUserId,
        manager,
      );

      let resolvedUser: UserEntity;
      if (linked?.user) {
        resolvedUser = linked.user;
      } else {
        if (!profile.email) {
          throw new UnauthorizedException('OAuth provider did not return an email address.');
        }

        const existingUser = await this.userRepository.findByEmail(profile.email, manager);
        resolvedUser =
          existingUser ??
          (await this.userRepository.createAndSave(
            {
              email: profile.email,
              passwordHash: null,
              displayName: profile.displayName,
              role: USER_ROLE.MEMBER,
              status: USER_STATUS.ACTIVE,
              emailVerifiedAt: profile.emailVerified ? now : null,
            },
            manager,
          ));

        await this.oauthAccountRepository.createAndSave(
          {
            userId: resolvedUser.id,
            provider: profile.provider,
            providerUserId: profile.providerUserId,
            providerEmail: profile.email,
          },
          manager,
        );
      }

      if (resolvedUser.status === USER_STATUS.SUSPENDED) {
        throw new ForbiddenException('This account is suspended.');
      }

      await this.userRepository.recordLastLogin(resolvedUser.id, now, manager);
      const session = await this.sessionRepository.createAndSave(
        {
          userId: resolvedUser.id,
          familyId,
          tokenHash,
          expiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
        manager,
      );

      return { user: resolvedUser, sessionId: session.id };
    });

    const accessToken = await this.tokenService.signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    });

    return {
      user: this.authMapper.toUserResponse(user),
      tokens: {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresInSeconds: this.tokenService.accessTokenTtlSeconds,
      },
    };
  }

  public async linkOAuthAccount(
    currentUser: AuthenticatedUser,
    provider: OAuthProvider,
    dto: OAuthLinkRequest,
    correlationId: string | null = null,
  ): Promise<OAuthProviderStatusResponse> {
    const strategy = this.oauthRegistry.getStrategy(provider);
    const profile = await strategy.exchangeCode({
      code: dto.code,
      state: dto.state,
      redirectUri: dto.redirectUri,
    });

    await this.dataSource.transaction(async (manager) => {
      const existingSubject = await this.oauthAccountRepository.findByProviderSubject(
        profile.provider,
        profile.providerUserId,
        manager,
      );
      if (existingSubject && existingSubject.userId !== currentUser.id) {
        throw new ConflictException(
          'This external OAuth account is already linked to another user.',
        );
      }

      const existingLink = await this.oauthAccountRepository.findByUserAndProvider(
        currentUser.id,
        profile.provider,
        manager,
      );
      if (existingLink) {
        throw new ConflictException(`A ${profile.provider} account is already linked.`);
      }

      await this.oauthAccountRepository.createAndSave(
        {
          userId: currentUser.id,
          provider: profile.provider,
          providerUserId: profile.providerUserId,
          providerEmail: profile.email,
        },
        manager,
      );
    });

    await this.emitAudit({
      actorId: currentUser.id,
      actorRole: currentUser.role,
      action: DOMAIN_EVENT.AUTH_OAUTH_LINKED,
      targetType: 'user',
      targetId: currentUser.id,
      correlationId,
      metadata: { provider: profile.provider },
      occurredAt: new Date(),
    });

    return {
      provider: strategy.provider,
      configured: strategy.isConfigured(),
    };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }

  private computeRefreshExpiry(now: Date): Date {
    return new Date(now.getTime() + this.tokenService.refreshTokenTtlSeconds * 1000);
  }
}
