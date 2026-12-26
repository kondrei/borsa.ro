import type { ConditionKind } from '@borsa/shared';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  CONDITION_FETCHER_STRATEGIES,
  type ConditionFetcherStrategy,
} from './condition-fetcher.strategy.js';

@Injectable()
export class ConditionFetcherRegistry {
  private readonly strategies = new Map<ConditionKind, ConditionFetcherStrategy>();

  public constructor(
    @Inject(CONDITION_FETCHER_STRATEGIES)
    registeredStrategies: readonly ConditionFetcherStrategy[],
  ) {
    for (const strategy of registeredStrategies) {
      this.strategies.set(strategy.kind, strategy);
    }
  }

  public get(kind: ConditionKind): ConditionFetcherStrategy {
    const strategy = this.strategies.get(kind);
    if (!strategy) {
      throw new NotFoundException(`No condition fetcher strategy registered for "${kind}".`);
    }
    return strategy;
  }

  public getRegisteredKinds(): readonly ConditionKind[] {
    return [...this.strategies.keys()];
  }
}
