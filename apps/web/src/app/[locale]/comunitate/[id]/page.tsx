import { COMMUNITY_POST_KIND } from '@borsa/shared';
import { ArrowLeft, Calendar, Lock, MapPin, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AbuseReportModal, CommunityPostBody } from '@/components/features/community';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Container, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { getPublishedCommunityPostById } from '@/lib/api';
import { formatCommunityDateTime, formatPriceRon } from '@/lib/community/format-community';
import { getCommunityDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';
import { cn } from '@/lib/utils/cn';

export interface CommunityPostDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) {
    return {};
  }

  const dictionary = getCommunityDictionary(locale);
  const lookup = await getPublishedCommunityPostById(id);
  if (lookup.status !== 'found') {
    return buildLocalizedMetadata({
      locale,
      pathname: `/comunitate/${id}`,
      title: dictionary.seo.indexTitle,
      description: dictionary.seo.detailDescriptionFallback,
      noIndex: true,
    });
  }

  const excerpt =
    lookup.post.body.length > 160
      ? `${lookup.post.body.slice(0, 157).trimEnd()}…`
      : lookup.post.body;

  return buildLocalizedMetadata({
    locale,
    pathname: `/comunitate/${lookup.post.id}`,
    title: `${lookup.post.title} — ${dictionary.kinds[lookup.post.kind]}`,
    description: excerpt || dictionary.seo.detailDescriptionFallback,
    ogType: 'article',
    publishedTime: lookup.post.publishedAt ?? lookup.post.createdAt,
    modifiedTime: lookup.post.updatedAt,
  });
}

export default async function CommunityPostDetailPage({
  params,
}: Readonly<CommunityPostDetailPageProps>): Promise<ReactNode> {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getCommunityDictionary(locale);
  const lookup = await getPublishedCommunityPostById(id);

  if (lookup.status === 'not_found') {
    notFound();
  }

  if (lookup.status === 'error') {
    return (
      <PageHero imageSrc={PAGE_HERO_IMAGES.community} variant="backdrop" height="sm">
        <Container className="max-w-3xl">
          <Link href={`/${locale}/comunitate`} className={buttonClassName('outline', 'sm')}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dictionary.detail.backToBoard}
          </Link>
          <div className="mt-6">
            {lookup.error ? (
              <ProblemBanner
                error={lookup.error}
                requestIdLabel="Request ID"
                rateLimitPrefix="Retry in"
                rateLimitSecondsSuffix="s"
              />
            ) : (
              <StatusBanner
                variant="error"
                title={dictionary.detail.unavailableTitle}
                message={dictionary.detail.unavailableDetail}
              />
            )}
          </div>
        </Container>
      </PageHero>
    );
  }

  const { post } = lookup;
  const isMemorial = post.kind === COMMUNITY_POST_KIND.MEMORIAL;
  const publishedDate = formatCommunityDateTime(post.publishedAt ?? post.createdAt, locale);

  return (
    <PageHero
      imageSrc={isMemorial ? PAGE_HERO_IMAGES.twilight : PAGE_HERO_IMAGES.community}
      variant="backdrop"
      height="sm"
    >
      <Container className="max-w-3xl">
        <div className="mb-6">
          <Link
            href={`/${locale}/comunitate?kind=${post.kind}`}
            className={buttonClassName('glass', 'sm')}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dictionary.detail.backToBoard}
          </Link>
        </div>

        <article
          data-post-kind={post.kind}
          data-memorial-surface={isMemorial ? 'true' : undefined}
          className={cn(
            'rounded-2xl border p-6 backdrop-blur-xl sm:p-8',
            isMemorial
              ? 'border-white/8 bg-[var(--memorial-surface)]/95'
              : 'border-[var(--glass-border)] bg-[var(--bg-surface)]/88',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium',
                isMemorial
                  ? 'border-slate-500/25 bg-slate-800/60 text-slate-300'
                  : post.kind === COMMUNITY_POST_KIND.LOST_FOUND
                    ? 'border-amber-400/25 bg-amber-400/10 text-amber-200'
                    : 'border-sky-400/25 bg-sky-400/10 text-sky-200',
              )}
            >
              {dictionary.kinds[post.kind]}
            </span>

            {isMemorial ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {dictionary.detail.memorialVerifiedBadge}
              </span>
            ) : post.priceRon !== null ? (
              <span className="tabular-nums text-lg font-bold text-primary">
                {formatPriceRon(post.priceRon, locale)}
              </span>
            ) : null}
          </div>

          <h1
            className={cn(
              'mt-4 font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl',
              isMemorial ? 'text-slate-100' : 'text-primary',
            )}
          >
            {post.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-white/10 pb-5 text-xs text-muted">
            {publishedDate ? (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {dictionary.detail.publishedAt}: {publishedDate}
              </span>
            ) : null}
            {post.locationLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {dictionary.detail.locationLabel}: {post.locationLabel}
              </span>
            ) : null}
          </div>

          <div className="mt-6">
            <CommunityPostBody body={post.body} isMemorial={isMemorial} />
          </div>

          {isMemorial ? (
            <div className="mt-8 rounded-xl border border-slate-500/20 bg-slate-950/40 px-4 py-3 text-xs leading-relaxed text-slate-300/85">
              {dictionary.detail.memorialDignityNote}
            </div>
          ) : post.hasContactInfo ? (
            <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-xs text-secondary">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <span>{dictionary.detail.contactPrivacyNote}</span>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <Link href={`/${locale}/comunitate`} className={buttonClassName('outline', 'sm')}>
              {dictionary.detail.backToBoard}
            </Link>

            <AbuseReportModal locale={locale} postId={post.id} labels={dictionary.abuseReport} />
          </div>
        </article>
      </Container>
    </PageHero>
  );
}
