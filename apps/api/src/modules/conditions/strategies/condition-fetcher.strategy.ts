import type { ConditionKind, ConditionPayload, ConditionSeverity } from '@borsa/shared';

export const CONDITION_FETCHER_STRATEGIES = Symbol('CONDITION_FETCHER_STRATEGIES');

export interface FetchedConditionData {
  readonly severity: ConditionSeverity;
  readonly summaryRo: string;
  readonly summaryEn: string | null;
  readonly summaryIt: string | null;
  readonly payload: ConditionPayload;
}

export interface ConditionFetcherStrategy {
  readonly kind: ConditionKind;
  fetch(): Promise<FetchedConditionData>;
}
