import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { CommunityKindTabs, CommunityPostCard } from '@/components/features/community';
import { AtmosphericHero } from '@/components/hero';
import { Container, buttonClassName } from '@/components/ui';
import { getConditionsOverview, listPublishedCommunityPosts } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { buildCommunityBoardHref, parseCommunitySearchParams } from '@/lib/community/query-params';
import { getCommunityDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface CommunityBoardPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    kind?: string | string[] | undefined;
    page?: string | string[] | undefined;
    atmosphere?: string | string[] | undefined;
  }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    return {};
  }
  const dictionary = getCommunityDictionary(locale);
  const atmosphere = resolveAtmosphere();
  const hero = selectHeroForScreen('community', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: '/comunitate',
    title: dictionary.seo.indexTitle,
    description: dictionary.seo.indexDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function CommunityBoardPage({
  params,
  searchParams,
}: Readonly<CommunityBoardPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getCommunityDictionary(locale);
  const filters = parseCommunitySearchParams(resolvedSearch);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [conditionsResult, postsResult] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    listPublishedCommunityPosts({
      page: filters.page,
      limit: 12,
      kind: filters.kind,
    }),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  const posts = postsResult?.items ?? [];
  const meta = postsResult?.meta ?? null;

  return (
    <div className="pb-20">
      <AtmosphericHero
        screenKey="community"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        eyebrow={dictionary.hero.eyebrow}
        title={dictionary.hero.title}
        subtitle={dictionary.hero.subtitle}
        actions={
          <>
            <Link href={`/${locale}/comunitate/nou`} className={buttonClassName('primary', 'md')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {dictionary.hero.newPostCta}
            </Link>
            <Link href={`/${locale}/account/postari`} className={buttonClassName('glass', 'md')}>
              {dictionary.hero.myPostsCta}
            </Link>
          </>
        }
        bottomSlot={
          <CommunityKindTabs
            locale={locale}
            activeKind={filters.kind}
            labels={{
              all: dictionary.tabs.all,
              filterAriaLabel: dictionary.tabs.filterAriaLabel,
              kinds: dictionary.kinds,
            }}
          />
        }
      />

      <Container className="mt-8 sm:mt-10">
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-10 text-center">
            <h2 className="font-display text-xl font-semibold text-primary">
              {dictionary.empty.title}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-secondary">
              {dictionary.empty.description}
            </p>
            <div className="mt-6">
              <Link href={`/${locale}/comunitate/nou`} className={buttonClassName('primary', 'md')}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {dictionary.empty.actionLabel}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  locale={locale}
                  post={post}
                  labels={{
                    kinds: dictionary.kinds,
                    readMore: dictionary.card.readMore,
                    memorialVerified: dictionary.card.memorialVerified,
                    publishedLabel: dictionary.card.publishedLabel,
                  }}
                />
              ))}
            </div>

            {meta && meta.totalPages > 1 ? (
              <nav
                aria-label="Pagination"
                className="mt-10 flex items-center justify-between gap-4 border-t border-white/10 pt-6"
              >
                {meta.hasPreviousPage ? (
                  <Link
                    href={buildCommunityBoardHref(locale, {
                      kind: filters.kind,
                      page: meta.page - 1,
                    })}
                    className={buttonClassName('outline', 'sm')}
                  >
                    {dictionary.pagination.previous}
                  </Link>
                ) : (
                  <span />
                )}

                <span className="tabular-nums text-xs text-muted">
                  {dictionary.pagination.pageOf
                    .replace('{page}', String(meta.page))
                    .replace('{total}', String(meta.totalPages))}
                </span>

                {meta.hasNextPage ? (
                  <Link
                    href={buildCommunityBoardHref(locale, {
                      kind: filters.kind,
                      page: meta.page + 1,
                    })}
                    className={buttonClassName('outline', 'sm')}
                  >
                    {dictionary.pagination.next}
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        )}
      </Container>
    </div>
  );
}
