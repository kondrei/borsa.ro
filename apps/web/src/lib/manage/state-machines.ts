import {
  ARTICLE_STATUS,
  BUSINESS_STATUS,
  EVENT_STATUS,
  type ArticleStatus,
  type BusinessStatus,
  type EventStatus,
} from '@borsa/shared';

export const ALLOWED_BUSINESS_TRANSITIONS: Readonly<
  Record<BusinessStatus, readonly BusinessStatus[]>
> = {
  [BUSINESS_STATUS.DRAFT]: [BUSINESS_STATUS.PUBLISHED, BUSINESS_STATUS.ARCHIVED],
  [BUSINESS_STATUS.PUBLISHED]: [
    BUSINESS_STATUS.SUSPENDED,
    BUSINESS_STATUS.ARCHIVED,
    BUSINESS_STATUS.DRAFT,
  ],
  [BUSINESS_STATUS.SUSPENDED]: [BUSINESS_STATUS.PUBLISHED, BUSINESS_STATUS.ARCHIVED],
  [BUSINESS_STATUS.ARCHIVED]: [BUSINESS_STATUS.DRAFT],
};

export const ALLOWED_ARTICLE_TRANSITIONS: Readonly<
  Record<ArticleStatus, readonly ArticleStatus[]>
> = {
  [ARTICLE_STATUS.DRAFT]: [ARTICLE_STATUS.PUBLISHED],
  [ARTICLE_STATUS.PUBLISHED]: [ARTICLE_STATUS.ARCHIVED],
  [ARTICLE_STATUS.ARCHIVED]: [],
};

export const ALLOWED_EVENT_TRANSITIONS: Readonly<Record<EventStatus, readonly EventStatus[]>> = {
  [EVENT_STATUS.DRAFT]: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.ARCHIVED],
  [EVENT_STATUS.PUBLISHED]: [EVENT_STATUS.CANCELLED, EVENT_STATUS.ARCHIVED],
  [EVENT_STATUS.CANCELLED]: [EVENT_STATUS.ARCHIVED],
  [EVENT_STATUS.ARCHIVED]: [],
};

export function getAllowedBusinessTransitions(status: BusinessStatus): readonly BusinessStatus[] {
  return ALLOWED_BUSINESS_TRANSITIONS[status];
}

export function getAllowedArticleTransitions(status: ArticleStatus): readonly ArticleStatus[] {
  return ALLOWED_ARTICLE_TRANSITIONS[status];
}

export function getAllowedEventTransitions(status: EventStatus): readonly EventStatus[] {
  return ALLOWED_EVENT_TRANSITIONS[status];
}
