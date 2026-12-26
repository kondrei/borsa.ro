import { OAUTH_PROVIDER } from '@borsa/shared';
import { Injectable, NotImplementedException } from '@nestjs/common';
import type {
  OAuthAuthorizationParams,
  OAuthExchangeParams,
  OAuthProviderStrategy,
  OAuthUserProfile,
} from './oauth-provider.strategy.js';

@Injectable()
export class FacebookOAuthStrategy implements OAuthProviderStrategy {
  public readonly provider = OAUTH_PROVIDER.FACEBOOK;

  public isConfigured(): boolean {
    return false;
  }

  public buildAuthorizationUrl(_params: OAuthAuthorizationParams): string {
    throw new NotImplementedException(
      'Facebook OAuth provider is not configured in this environment.',
    );
  }

  public exchangeCode(_params: OAuthExchangeParams): Promise<OAuthUserProfile> {
    return Promise.reject(
      new NotImplementedException(
        'Facebook OAuth provider is not configured in this environment.',
      ),
    );
  }
}
