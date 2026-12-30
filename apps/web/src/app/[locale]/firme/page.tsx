import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DirectoryExplorer, DirectoryFilters } from '@/components/features/directory';
import { AtmosphericHero } from '@/components/hero';
import { Container } from '@/components/ui';
import { getConditionsOverview, listPublishedBusinesses } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import {
  parseDirectoryFilterState,
  toListBusinessesQuery,
  type RawDirectorySearchParams,
} from '@/lib/directory/query-params';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface DirectoryPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<
    RawDirectorySearchParams & {
      atmosphere?: string | string[] | undefined;
    }
  >;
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
  const dictionary = getDictionary(locale);
  const atmosphere = resolveAtmosphere();
  const hero = selectHeroForScreen('directory', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: '/firme',
    title: dictionary.seo.directoryTitle,
    description: dictionary.seo.directoryDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function DirectoryPage({
  params,
  searchParams,
}: Readonly<DirectoryPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const filterState = parseDirectoryFilterState(resolvedSearch);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [conditionsResult, businessesResult] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    listPublishedBusinesses(toListBusinessesQuery(locale, filterState, 12)),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  return (
    <div className="pb-16">
      <AtmosphericHero
        screenKey="directory"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={dictionary.directory.eyebrow}
        title={dictionary.directory.title}
        subtitle={dictionary.directory.subtitle}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
      />

      <section className="pt-6 sm:pt-8">
        <Container className="space-y-6">
          <DirectoryFilters
            locale={locale}
            state={filterState}
            totalItems={businessesResult?.meta.totalItems ?? null}
            labels={{
              filtersLabel: dictionary.directory.filtersLabel,
              categoriesLabel: dictionary.directory.categoriesLabel,
              allTypes: dictionary.directory.allTypes,
              featuredOnly: dictionary.directory.featuredOnly,
              verifiedOnly: dictionary.directory.verifiedOnly,
              clearFilters: dictionary.directory.clearFilters,
              clearBounds: dictionary.directory.clearBounds,
              activeBoundsNotice: dictionary.directory.activeBoundsNotice,
              resultsCountLabel: dictionary.directory.resultsCountLabel,
              businessTypes: dictionary.directory.businessTypes,
            }}
          />

          <DirectoryExplorer
            locale={locale}
            businesses={businessesResult?.items ?? null}
            meta={businessesResult?.meta ?? null}
            filterState={filterState}
            labels={{
              listViewLabel: dictionary.directory.listViewLabel,
              mapViewLabel: dictionary.directory.mapViewLabel,
              viewToggleLabel: dictionary.directory.viewToggleLabel,
              emptyTitle: dictionary.directory.emptyTitle,
              emptyDetail: dictionary.directory.emptyDetail,
              clearFilters: dictionary.directory.clearFilters,
              unavailableTitle: dictionary.directory.unavailableTitle,
              unavailableDetail: dictionary.directory.unavailableDetail,
              paginationPrevious: dictionary.content.pagination.previous,
              paginationNext: dictionary.content.pagination.next,
              paginationPageOf: dictionary.content.pagination.pageOf,
              paginationNavLabel: dictionary.directory.paginationNavLabel,
              businessTypes: dictionary.directory.businessTypes,
              card: {
                featuredBadge: dictionary.directory.featuredBadge,
                verifiedBadge: dictionary.directory.verifiedBadge,
                openNowLabel: dictionary.directory.openingHours.openNow,
                closedNowLabel: dictionary.directory.openingHours.closedNow,
                unspecifiedHoursLabel: dictionary.directory.openingHours.unspecified,
                noCoordinatesLabel: dictionary.directory.noCoordinatesLabel,
              },
              map: {
                searchThisArea: dictionary.directory.searchThisArea,
                clearBounds: dictionary.directory.clearBounds,
                mapPopupCta: dictionary.directory.mapPopupCta,
                mapUnavailableTitle: dictionary.directory.mapUnavailableTitle,
                mapUnavailableDetail: dictionary.directory.mapUnavailableDetail,
                mapRegionLabel: dictionary.directory.mapRegionLabel,
                featuredBadge: dictionary.directory.featuredBadge,
              },
            }}
          />
        </Container>
      </section>
    </div>
  );
}
