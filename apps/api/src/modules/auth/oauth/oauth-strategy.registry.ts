import type { OAuthProvider } from '@borsa/shared';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  OAUTH_STRATEGIES_TOKEN,
  type OAuthProviderStrategy,
} from './oauth-provider.strategy.js';

@Injectable()
export class OAuthStrategyRegistry {
  private readonly strategies: ReadonlyMap<OAuthProvider, OAuthProviderStrategy>;

  public constructor(
    @Inject(OAUTH_STRATEGIES_TOKEN)
    strategies: readonly OAuthProviderStrategy[],
  ) {
    const map = new Map<OAuthProvider, OAuthProviderStrategy>();
    for (const strategy of strategies) {
      map.set(strategy.provider, strategy);
    }
    this.strategies = map;
  }

  public getStrategy(provider: OAuthProvider): OAuthProviderStrategy {
    const strategy = this.strategies.get(provider);
    if (!strategy) {
      throw new BadRequestException(`Unsupported OAuth provider: ${provider}`);
    }
    return strategy;
  }

  public listProviders(): readonly {
    readonly provider: OAuthProvider;
    readonly configured: boolean;
  }[] {
    return Array.from(this.strategies.values()).map((strategy) => ({
      provider: strategy.provider,
      configured: strategy.isConfigured(),
    }));
  }
}
