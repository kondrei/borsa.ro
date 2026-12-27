import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { PolicyGuard } from '../../common/guards/policy.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ACCESS_TOKEN_VERIFIER, USER_READ_PORT } from '../../common/ports/user-read.port.js';
import { USER_ROLE_PROMOTION_PORT } from '../../common/ports/user-role-promotion.port.js';
import { NewsletterModule } from '../newsletter/newsletter.module.js';
import { UserReadAdapter } from './adapters/user-read.adapter.js';
import { UserRolePromotionAdapter } from './adapters/user-role-promotion.adapter.js';
import { AdminInvitationsController } from './admin-invitations.controller.js';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminUsersService } from './admin-users.service.js';
import { AuthCredentialsService } from './auth-credentials.service.js';
import { AuthController } from './auth.controller.js';
import { AuthMapper } from './auth.mapper.js';
import { AuthService } from './auth.service.js';
import { OAuthAccountEntity } from './entities/oauth-account.entity.js';
import { UserActionTokenEntity } from './entities/user-action-token.entity.js';
import { UserSessionEntity } from './entities/user-session.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { FacebookOAuthStrategy } from './oauth/facebook-oauth.strategy.js';
import { GoogleOAuthStrategy } from './oauth/google-oauth.strategy.js';
import { OAUTH_STRATEGIES_TOKEN } from './oauth/oauth-provider.strategy.js';
import { OAuthStrategyRegistry } from './oauth/oauth-strategy.registry.js';
import { PasswordService } from './password.service.js';
import { SessionOwnershipPolicy } from './policies/session-ownership.policy.js';
import { OAuthAccountRepository } from './repositories/oauth-account.repository.js';
import { UserActionTokenRepository } from './repositories/user-action-token.repository.js';
import { UserSessionRepository } from './repositories/user-session.repository.js';
import { UserRepository } from './repositories/user.repository.js';
import { TokenService } from './token.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      UserSessionEntity,
      OAuthAccountEntity,
      UserActionTokenEntity,
    ]),
    NewsletterModule,
  ],
  controllers: [AuthController, UsersController, AdminUsersController, AdminInvitationsController],
  providers: [
    UserRepository,
    UserSessionRepository,
    OAuthAccountRepository,
    UserActionTokenRepository,
    PasswordService,
    TokenService,
    AuthMapper,
    AuthService,
    AuthCredentialsService,
    UsersService,
    AdminUsersService,
    GoogleOAuthStrategy,
    FacebookOAuthStrategy,
    {
      provide: OAUTH_STRATEGIES_TOKEN,
      inject: [GoogleOAuthStrategy, FacebookOAuthStrategy],
      useFactory: (google: GoogleOAuthStrategy, facebook: FacebookOAuthStrategy) => [
        google,
        facebook,
      ],
    },
    OAuthStrategyRegistry,
    SessionOwnershipPolicy,
    UserReadAdapter,
    UserRolePromotionAdapter,
    {
      provide: USER_READ_PORT,
      useExisting: UserReadAdapter,
    },
    {
      provide: USER_ROLE_PROMOTION_PORT,
      useExisting: UserRolePromotionAdapter,
    },
    {
      provide: ACCESS_TOKEN_VERIFIER,
      useExisting: TokenService,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PolicyGuard,
    },
  ],
  exports: [USER_READ_PORT, USER_ROLE_PROMOTION_PORT],
})
export class AuthModule {}
