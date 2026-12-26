import { ARTICLE_STATUS, type ArticleStatus } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';

const ALLOWED_TRANSITIONS: Readonly<Record<ArticleStatus, readonly ArticleStatus[]>> = {
  [ARTICLE_STATUS.DRAFT]: [ARTICLE_STATUS.PUBLISHED],
  [ARTICLE_STATUS.PUBLISHED]: [ARTICLE_STATUS.ARCHIVED],
  [ARTICLE_STATUS.ARCHIVED]: [],
};

export function canTransitionArticleStatus(
  from: ArticleStatus,
  to: ArticleStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertArticleStatusTransition(
  from: ArticleStatus,
  to: ArticleStatus,
): void {
  if (!canTransitionArticleStatus(from, to)) {
    throw new ConflictException(
      `Illegal article status transition from "${from}" to "${to}".`,
    );
  }
}
