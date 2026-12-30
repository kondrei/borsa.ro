import { CalendarDays } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { PaginationNav } from '@/components/features/content';
import { EventCard, EventsFilters } from '@/components/features/events';
import { AtmosphericHero } from '@/components/hero';
import { buttonClassName, Container, GlassPanel } from '@/components/ui';
import { getConditionsOverview, listPublishedEvents, listThisWeekendEvents } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { groupEventsByBucharestDay } from '@/lib/events/format-event';
import {
  buildEventsQueryRecord,
  parseEventsFilterState,
  toListEventsQuery,
  toThisWeekendQuery,
  type RawEventsSearchParams,
} from '@/lib/events/query-params';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface EventsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<
    RawEventsSearchParams & {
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
  const hero = selectHeroForScreen('events', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: '/evenimente',
    title: dictionary.seo.eventsTitle,
    description: dictionary.seo.eventsDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function EventsPage({
  params,
  searchParams,
}: Readonly<EventsPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const filterState = parseEventsFilterState(resolvedSearch);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [conditionsResult, eventsResult] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    filterState.tab === 'weekend'
      ? listThisWeekendEvents(toThisWeekendQuery(locale, filterState, 12))
      : listPublishedEvents(toListEventsQuery(locale, filterState, 12)),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  const dayGroups = eventsResult ? groupEventsByBucharestDay(eventsResult.items, locale) : [];

  return (
    <div className="pb-16">
      <AtmosphericHero
        screenKey="events"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={dictionary.events.eyebrow}
        title={dictionary.events.title}
        subtitle={dictionary.events.subtitle}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
      />

      <section className="pt-6 sm:pt-8">
        <Container className="space-y-6">
          <EventsFilters
            locale={locale}
            state={filterState}
            labels={{
              tabWeekend: dictionary.events.tabWeekend,
              tabUpcoming: dictionary.events.tabUpcoming,
              weekendTimezoneNote: dictionary.events.weekendTimezoneNote,
              categoriesLabel: dictionary.events.categoriesLabel,
              allCategories: dictionary.events.allCategories,
              featuredOnly: dictionary.events.featuredOnly,
              fromLabel: dictionary.events.fromLabel,
              toLabel: dictionary.events.toLabel,
              applyDatesCta: dictionary.events.applyDatesCta,
              clearFilters: dictionary.events.clearFilters,
              categories: dictionary.events.categories,
            }}
          />

          {!eventsResult ? (
            <GlassPanel padding="lg" className="text-center">
              <p className="font-display text-lg font-semibold text-primary">
                {dictionary.events.unavailableTitle}
              </p>
              <p className="mt-1 text-sm text-secondary">{dictionary.events.unavailableDetail}</p>
            </GlassPanel>
          ) : eventsResult.items.length === 0 ? (
            <GlassPanel padding="lg" className="flex flex-col items-center text-center">
              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
              >
                <CalendarDays className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-semibold text-primary">
                {filterState.tab === 'weekend'
                  ? dictionary.events.emptyWeekendTitle
                  : dictionary.events.emptyUpcomingTitle}
              </h2>
              <p className="mt-1 max-w-md text-sm text-secondary">
                {filterState.tab === 'weekend'
                  ? dictionary.events.emptyWeekendDetail
                  : dictionary.events.emptyUpcomingDetail}
              </p>
              {filterState.tab === 'weekend' ? (
                <Link
                  href={`/${locale}/evenimente?tab=upcoming`}
                  className={buttonClassName('glass', 'sm', 'mt-5 rounded-xl text-primary')}
                >
                  {dictionary.events.tabUpcoming}
                </Link>
              ) : (
                <Link
                  href={`/${locale}/evenimente`}
                  className={buttonClassName('glass', 'sm', 'mt-5 rounded-xl text-primary')}
                >
                  {dictionary.events.clearFilters}
                </Link>
              )}
            </GlassPanel>
          ) : (
            <div className="space-y-8">
              {dayGroups.map((group) => (
                <section key={group.dayKey} className="space-y-4">
                  <h2 className="font-display text-lg sm:text-xl font-semibold capitalize tracking-tight text-slate-100 border-b border-white/10 pb-2">
                    {group.heading}
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                    {group.events.map((eventItem) => (
                      <EventCard
                        key={eventItem.id}
                        event={eventItem}
                        locale={locale}
                        labels={{
                          categoryLabel: dictionary.events.categories[eventItem.category],
                          featuredBadge: dictionary.events.featuredBadge,
                          allDayLabel: dictionary.events.allDayLabel,
                          cancelledLabel: dictionary.events.statuses.cancelled,
                        }}
                      />
                    ))}
                  </div>
                </section>
              ))}

              <PaginationNav
                meta={eventsResult.meta}
                basePath={`/${locale}/evenimente`}
                queryParams={buildEventsQueryRecord(filterState)}
                dictionary={dictionary}
              />
            </div>
          )}
        </Container>
      </section>
    </div>
  );
}
