import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ConditionsStrip } from '@/components/features/conditions';
import { ArticleCard } from '@/components/features/content';
import { EventCard } from '@/components/features/events';
import { AtmosphericHero } from '@/components/hero';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { Container, PhotoCard } from '@/components/ui';
import { getConditionsOverview, listPublishedArticles, listThisWeekendEvents } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata, buildWebSiteJsonLd } from '@/lib/seo';

export interface HomePageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ atmosphere?: string | string[] | undefined }>;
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
  const hero = selectHeroForScreen('home', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: '',
    title: dictionary.seo.homeTitle,
    description: dictionary.seo.homeDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function HomePage({
  params,
  searchParams,
}: Readonly<HomePageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [conditionsResult, articlesResult, weekendEventsResult] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    listPublishedArticles({ locale, page: 1, limit: 4 }),
    listThisWeekendEvents({ locale, page: 1, limit: 3 }),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  const featuredArticles = articlesResult?.items ?? [];
  const weekendEvents = weekendEventsResult?.items ?? [];
  const { cards } = dictionary.home;

  const portalHighlights = [
    {
      key: 'trails',
      title: cards.trails.title,
      imageSrc: '/images/card-pietrosul-trails.jpg',
      imageAlt: cards.trails.alt,
      href: `/${locale}/ghid`,
      badge: dictionary.nav.guides,
    },
    {
      key: 'winterGuide',
      title: cards.winterGuide.title,
      imageSrc: '/images/card-complex-borsa.jpg',
      imageAlt: cards.winterGuide.alt,
      href: `/${locale}/conditii`,
      badge: dictionary.nav.conditions,
    },
    {
      key: 'stays',
      title: cards.stays.title,
      imageSrc: '/images/card-cazare-pensiuni.jpg',
      imageAlt: cards.stays.alt,
      href: `/${locale}/firme?businessType=accommodation`,
      badge: dictionary.nav.directory,
    },
    {
      key: 'classifiedsEvents',
      title: cards.classifiedsEvents.title,
      imageSrc: '/images/card-community-events.jpg',
      imageAlt: cards.classifiedsEvents.alt,
      href: `/${locale}/comunitate`,
      badge: dictionary.nav.community,
    },
  ];

  const websiteJsonLd = buildWebSiteJsonLd(locale, dictionary.seo.homeDescription);

  return (
    <div className="pb-16">
      <JsonLdScript data={websiteJsonLd} />

      <AtmosphericHero
        screenKey="home"
        atmosphere={atmosphere}
        locale={locale}
        height="home"
        priority
        title={dictionary.home.title}
        subtitle={dictionary.home.subtitle}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
        bottomSlot={<ConditionsStrip overview={overview} locale={locale} dictionary={dictionary} />}
      />

      {/* Primary 4-column Photo-Card Grid matching docs/design-reference.jpg */}
      <section
        id="showcase"
        aria-label={dictionary.home.showcaseRegionLabel}
        className="scroll-mt-24 pt-5 sm:pt-7"
      >
        <Container>
          {featuredArticles.length > 0 ? (
            <div className="space-y-10">
              <div>
                <div className="mb-4 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-slate-50">
                      {dictionary.content.featuredHeading}
                    </h2>
                    <p className="mt-1 text-sm text-secondary">
                      {dictionary.content.featuredSubtitle}
                    </p>
                  </div>
                  <Link
                    href={`/${locale}/ghid`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--accent-alpine)] transition-colors hover:text-sky-300"
                  >
                    <span>{dictionary.content.viewAllGuides}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
                  {featuredArticles.map((article) => (
                    <ArticleCard
                      key={article.id}
                      article={article}
                      locale={locale}
                      dictionary={dictionary}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-4">
                  <h2 className="font-display text-xl md:text-2xl font-semibold tracking-tight text-slate-50">
                    {dictionary.content.portalExploreHeading}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.content.portalExploreSubtitle}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
                  {portalHighlights.map((card) => (
                    <PhotoCard
                      key={card.key}
                      title={card.title}
                      imageSrc={card.imageSrc}
                      imageAlt={card.imageAlt}
                      badge={card.badge}
                      href={card.href}
                      sizes="(max-width: 1024px) 50vw, 25vw"
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
              {portalHighlights.map((card) => (
                <PhotoCard
                  key={card.key}
                  title={card.title}
                  imageSrc={card.imageSrc}
                  imageAlt={card.imageAlt}
                  href={card.href}
                  sizes="(max-width: 1024px) 50vw, 25vw"
                />
              ))}
            </div>
          )}

          {weekendEvents.length > 0 ? (
            <div className="mt-10">
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl md:text-2xl font-semibold tracking-tight text-slate-50">
                    {dictionary.events.homeWeekendHeading}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.events.homeWeekendSubtitle}
                  </p>
                </div>
                <Link
                  href={`/${locale}/evenimente`}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--accent-alpine)] transition-colors hover:text-sky-300"
                >
                  <span>{dictionary.events.viewAllEvents}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                {weekendEvents.map((eventItem) => (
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
            </div>
          ) : null}
        </Container>
      </section>
    </div>
  );
}
