import {
  COMMUNITY_POST_KIND,
  type CommunityPostKind,
  type CommunityPostPublicResponse,
} from '@borsa/shared';
import { ArrowRight, Calendar, MapPin, ShieldCheck, Tag } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatCommunityDateTime, formatPriceRon } from '@/lib/community/format-community';
import type { ContentLocale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';

export interface CommunityPostCardLabels {
  readonly kinds: Readonly<Record<CommunityPostKind, string>>;
  readonly readMore: string;
  readonly memorialVerified: string;
  readonly publishedLabel: string;
}

export interface CommunityPostCardProps {
  readonly locale: ContentLocale;
  readonly post: CommunityPostPublicResponse;
  readonly labels: CommunityPostCardLabels;
}

export function CommunityPostCard({
  locale,
  post,
  labels,
}: Readonly<CommunityPostCardProps>): ReactNode {
  const isMemorial = post.kind === COMMUNITY_POST_KIND.MEMORIAL;
  const timestamp = formatCommunityDateTime(post.publishedAt ?? post.createdAt, locale);
  const excerpt = post.body.length > 180 ? `${post.body.slice(0, 177).trimEnd()}…` : post.body;

  return (
    <article
      data-post-kind={post.kind}
      data-memorial-surface={isMemorial ? 'true' : undefined}
      className={cn(
        'group relative flex h-full flex-col rounded-2xl border p-5 transition-colors',
        isMemorial
          ? 'border-white/8 bg-[var(--memorial-surface)] hover:border-white/14'
          : 'border-[var(--glass-border)] bg-[var(--bg-surface)] hover:border-white/20 hover:bg-[var(--bg-surface-hover)]',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
            isMemorial
              ? 'border-slate-500/25 bg-slate-800/60 text-slate-300'
              : post.kind === COMMUNITY_POST_KIND.LOST_FOUND
                ? 'border-amber-400/25 bg-amber-400/10 text-amber-200'
                : 'border-sky-400/25 bg-sky-400/10 text-sky-200',
          )}
        >
          <Tag className="h-3 w-3" aria-hidden="true" />
          {labels.kinds[post.kind]}
        </span>

        {!isMemorial && post.priceRon !== null ? (
          <span className="tabular-nums text-sm font-semibold text-primary">
            {formatPriceRon(post.priceRon, locale)}
          </span>
        ) : null}

        {isMemorial ? (
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {labels.memorialVerified}
          </span>
        ) : null}
      </div>

      <h2
        className={cn(
          'mt-3 font-display text-lg font-semibold leading-snug tracking-tight',
          isMemorial ? 'text-slate-100' : 'text-primary',
        )}
      >
        <Link
          href={`/${locale}/comunitate/${post.id}`}
          className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] rounded-lg"
        >
          {post.title}
        </Link>
      </h2>

      <p
        className={cn(
          'mt-2 line-clamp-3 flex-1 text-sm leading-relaxed',
          isMemorial ? 'text-slate-300/85' : 'text-secondary',
        )}
      >
        {excerpt}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3 text-xs text-muted">
        <div className="flex flex-wrap items-center gap-3">
          {post.locationLabel ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {post.locationLabel}
            </span>
          ) : null}
          {timestamp ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{labels.publishedLabel}: </span>
              {timestamp}
            </span>
          ) : null}
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1 font-medium',
            isMemorial ? 'text-slate-300' : 'text-[var(--accent-alpine)]',
          )}
        >
          {labels.readMore}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}
