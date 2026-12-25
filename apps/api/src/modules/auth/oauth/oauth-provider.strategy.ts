import type { OAuthProvider } from '@borsa/shared';

export const OAUTH_STRATEGIES_TOKEN = Symbol('OAUTH_STRATEGIES_TOKEN');

export interface OAuthAuthorizationParams {
  readonly state: string;
  readonly redirectUri?: string | undefined;
}

export interface OAuthExchangeParams {
  readonly code: string;
  readonly state: string;
  readonly redirectUri?: string | undefined;
}

export interface OAuthUserProfile {
  readonly provider: OAuthProvider;
  readonly providerUserId: string;
  readonly email: string | null;
  readonly displayName: string;
  readonly emailVerified: boolean;
}

export interface OAuthProviderStrategy {
  readonly provider: OAuthProvider;
  isConfigured(): boolean;
  buildAuthorizationUrl(params: OAuthAuthorizationParams): string;
  exchangeCode(params: OAuthExchangeParams): Promise<OAuthUserProfile>;
}
