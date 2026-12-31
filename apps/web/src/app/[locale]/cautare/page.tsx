import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { SearchBarClient, SearchResultCard } from '@/components/features/search';
import { AtmosphericHero } from '@/components/hero';
import { Container, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { getConditionsOverview, searchPortalContent } from '@/lib/api';
import { resolveAtmosphere } from '@/lib/atmosphere';
import { getSearchDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildSearchPageHref, parseSearchPageParams } from '@/lib/search/query-params';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface SearchPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    q?: string | string[] | undefined;
    types?: string | string[] | undefined;
    page?: string | string[] | undefined;
    atmosphere?: string | string[] | undefined;
  }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: Readonly<SearchPageProps>): Promise<Metadata> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  if (!isSupportedLocale(locale)) {
    return {};
  }

  const dictionary = getSearchDictionary(locale);
  const parsed = parseSearchPageParams(resolvedSearch);
  const title =
    parsed.q.length >= 2
      ? dictionary.seo.titleWithQuery.replace('{query}', parsed.q)
      : dictionary.seo.title;

  return buildLocalizedMetadata({
    locale,
    pathname: '/cautare',
    title,
    description: dictionary.seo.description,
    noIndex: true,
  });
}

export default async function SearchPage({
  params,
  searchParams,
}: Readonly<SearchPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getSearchDictionary(locale);
  const parsed = parseSearchPageParams(resolvedSearch);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;
  const shouldQuery = parsed.q.length >= 2;

  const [conditionsResult, searchResult] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    shouldQuery
      ? searchPortalContent({
          q: parsed.q,
          locale,
          ...(parsed.types.length > 0 ? { types: parsed.types.join(',') } : {}),
          page: parsed.page,
          limit: 12,
        })
      : Promise.resolve(null),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  return (
    <div className="pb-20">
      <AtmosphericHero
        screenKey="search"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        eyebrow={dictionary.hero.eyebrow}
        title={dictionary.hero.title}
        subtitle={dictionary.hero.subtitle}
        bottomSlot={
          <SearchBarClient
            locale={locale}
            initialQuery={parsed.q}
            activeTypes={parsed.types}
            labels={{
              form: dictionary.form,
              entityTypes: dictionary.entityTypes,
            }}
          />
        }
      />

      <Container className="mt-8 sm:mt-10">
        {!shouldQuery ? (
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-8">
            <h2 className="font-display text-lg font-semibold text-primary">
              {dictionary.results.minLengthTitle}
            </h2>
            <p className="mt-2 text-sm text-secondary">{dictionary.results.minLengthDescription}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">
                {dictionary.results.suggestionsLabel}
              </span>
              {dictionary.results.suggestions.map((suggestion) => (
                <Link
                  key={suggestion}
                  href={buildSearchPageHref(locale, { q: suggestion })}
                  className="rounded-xl border border-white/12 bg-slate-900/60 px-3 py-1 text-xs font-medium text-secondary transition-colors hover:border-sky-400/40 hover:text-primary"
                >
                  {suggestion}
                </Link>
              ))}
            </div>
          </div>
        ) : searchResult && !searchResult.ok ? (
          searchResult.error ? (
            <ProblemBanner
              error={searchResult.error}
              requestIdLabel="Request ID"
              rateLimitPrefix={dictionary.results.throttledTitle}
              rateLimitSecondsSuffix="s"
            />
          ) : (
            <StatusBanner
              variant="error"
              title={dictionary.results.throttledTitle}
              message={searchResult.detail}
            />
          )
        ) : searchResult && searchResult.ok ? (
          <>
            <p className="mb-6 tabular-nums text-sm text-secondary">
              {dictionary.results.summaryCount
                .replace('{total}', String(searchResult.data.meta.totalItems))
                .replace('{query}', searchResult.data.query)}
            </p>

            {searchResult.data.items.length === 0 ? (
              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-10 text-center">
                <h2 className="font-display text-lg font-semibold text-primary">
                  {dictionary.results.emptyTitle.replace('{query}', searchResult.data.query)}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-secondary">
                  {dictionary.results.emptyDescription}
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {searchResult.data.items.map((item) => (
                    <SearchResultCard
                      key={`${item.type}-${item.id}`}
                      locale={locale}
                      item={item}
                      labels={{
                        entityTypes: dictionary.entityTypes,
                        openResult: dictionary.results.openResult,
                      }}
                    />
                  ))}
                </div>

                {searchResult.data.meta.totalPages > 1 ? (
                  <nav
                    aria-label="Pagination"
                    className="mt-10 flex items-center justify-between gap-4 border-t border-white/10 pt-6"
                  >
                    {searchResult.data.meta.hasPreviousPage ? (
                      <Link
                        href={buildSearchPageHref(locale, {
                          q: parsed.q,
                          types: parsed.types,
                          page: searchResult.data.meta.page - 1,
                        })}
                        className={buttonClassName('outline', 'sm')}
                      >
                        {dictionary.results.previousPage}
                      </Link>
                    ) : (
                      <span />
                    )}

                    <span className="tabular-nums text-xs text-muted">
                      {dictionary.results.pageOf
                        .replace('{page}', String(searchResult.data.meta.page))
                        .replace('{total}', String(searchResult.data.meta.totalPages))}
                    </span>

                    {searchResult.data.meta.hasNextPage ? (
                      <Link
                        href={buildSearchPageHref(locale, {
                          q: parsed.q,
                          types: parsed.types,
                          page: searchResult.data.meta.page + 1,
                        })}
                        className={buttonClassName('outline', 'sm')}
                      >
                        {dictionary.results.nextPage}
                      </Link>
                    ) : (
                      <span />
                    )}
                  </nav>
                ) : null}
              </>
            )}
          </>
        ) : null}
      </Container>
    </div>
  );
}
