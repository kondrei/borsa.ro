import { SEARCH_ENTITY_TYPE, type SearchEntityType, type SearchResultItem } from '@borsa/shared';
import { ArrowRight, Building2, Calendar, Compass } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge, type BadgeVariant } from '@/components/ui';
import { formatCommunityDate } from '@/lib/community/format-community';
import type { ContentLocale } from '@/lib/i18n/config';
import { resolveSearchResultHref } from '@/lib/search/query-params';

export interface SearchResultCardLabels {
  readonly entityTypes: Readonly<Record<SearchEntityType, string>>;
  readonly openResult: string;
}

export interface SearchResultCardProps {
  readonly locale: ContentLocale;
  readonly item: SearchResultItem;
  readonly labels: SearchResultCardLabels;
}

const ENTITY_BADGE_VARIANT: Record<SearchEntityType, BadgeVariant> = {
  article: 'alpine',
  business: 'open',
  event: 'warn',
};

export function SearchResultCard({
  locale,
  item,
  labels,
}: Readonly<SearchResultCardProps>): ReactNode {
  const href = resolveSearchResultHref(locale, item);
  const dateLabel = formatCommunityDate(item.startsAt ?? item.publishedAt, locale);

  const Icon =
    item.type === SEARCH_ENTITY_TYPE.BUSINESS
      ? Building2
      : item.type === SEARCH_ENTITY_TYPE.EVENT
        ? Calendar
        : Compass;

  return (
    <article className="group relative flex flex-col rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-white/20 hover:bg-[var(--bg-surface-hover)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={ENTITY_BADGE_VARIANT[item.type]}>
          <Icon className="h-3 w-3" aria-hidden="true" />
          {labels.entityTypes[item.type]}
        </Badge>
        {item.category ? <span className="text-xs text-muted">{item.category}</span> : null}
      </div>

      <h2 className="mt-3 font-display text-lg font-semibold leading-snug text-primary">
        <Link
          href={href}
          className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] rounded-lg"
        >
          {item.title}
        </Link>
      </h2>

      {item.snippet ? (
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-secondary">
          {item.snippet}
        </p>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/8 pt-3 text-xs text-muted">
        <span className="tabular-nums">{dateLabel}</span>
        <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-alpine)]">
          {labels.openResult}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}
