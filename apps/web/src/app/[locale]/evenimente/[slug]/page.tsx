import { SlugSchema } from '@borsa/shared';
import { ArrowLeft, Calendar, Clock, ExternalLink, MapPin, Star } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ArticleBody, FallbackLocaleBanner } from '@/components/features/content';
import { BusinessMiniMap } from '@/components/features/directory';
import { AddToCalendarButton } from '@/components/features/events';
import { AtmosphericHero } from '@/components/hero';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { Badge, buttonClassName, Container, GlassPanel } from '@/components/ui';
import { getConditionsOverview, getPublishedEventBySlug } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { formatEventDayHeading, formatEventTimeRange } from '@/lib/events/format-event';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import {
  buildAbsoluteLocalizedUrl,
  buildBreadcrumbJsonLd,
  buildEventJsonLd,
  buildLocalizedMetadata,
} from '@/lib/seo';

export interface EventDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ atmosphere?: string | string[] | undefined }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    return {};
  }

  const lookup = await getPublishedEventBySlug(slug, locale);
  if (lookup.status !== 'found') {
    return {};
  }

  const { event } = lookup;
  const atmosphere = resolveAtmosphere();
  const hero = selectHeroForScreen('events', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: `/evenimente/${event.slug}`,
    title: event.translation.title,
    description: event.translation.summary ?? event.translation.description.slice(0, 160),
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: event.translation.title,
    modifiedTime: event.updatedAt,
  });
}

export default async function EventDetailPage({
  params,
  searchParams,
}: Readonly<EventDetailPageProps>): Promise<ReactNode> {
  const [{ locale, slug }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const parsedSlug = SlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const lookup = await getPublishedEventBySlug(parsedSlug.data, locale);

  if (lookup.status === 'not_found') {
    notFound();
  }

  if (lookup.status === 'error') {
    return (
      <Container className="py-16">
        <GlassPanel padding="lg" className="mx-auto max-w-2xl text-center">
          <h1 className="font-display text-2xl font-semibold text-primary">
            {dictionary.events.unavailableTitle}
          </h1>
          <p className="mt-2 text-sm text-secondary">{dictionary.events.unavailableDetail}</p>
          <Link
            href={`/${locale}/evenimente`}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-alpine)] hover:text-sky-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dictionary.events.backToEvents}
          </Link>
        </GlassPanel>
      </Container>
    );
  }

  const { event } = lookup;
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const conditionsResult = await getConditionsOverview({ noStore: hasDevOverride });
  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });
  const selectedHero = selectHeroForScreen('events', atmosphere);

  const categoryLabel = dictionary.events.categories[event.category];
  const dayHeading = formatEventDayHeading(event.startsAt, locale);
  const timeRange = formatEventTimeRange(
    event.startsAt,
    event.endsAt,
    event.isAllDay,
    locale,
    dictionary.events.allDayLabel,
  );
  const showFallbackBanner = locale !== 'ro' && event.resolvedLocale !== locale;
  const eventUrl = buildAbsoluteLocalizedUrl(locale, `/evenimente/${event.slug}`);
  const locationText = [event.venueName, event.venueAddress].filter(Boolean).join(', ');

  const eventJsonLd = buildEventJsonLd(event, locale, selectedHero.src);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    {
      name: dictionary.events.breadcrumbs.home,
      url: buildAbsoluteLocalizedUrl(locale, ''),
    },
    {
      name: dictionary.events.breadcrumbs.events,
      url: buildAbsoluteLocalizedUrl(locale, '/evenimente'),
    },
    {
      name: event.translation.title,
      url: eventUrl,
    },
  ]);

  return (
    <div className="pb-16">
      <JsonLdScript data={eventJsonLd} />
      <JsonLdScript data={breadcrumbJsonLd} />

      <AtmosphericHero
        screenKey="events"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={categoryLabel}
        title={event.translation.title}
        subtitle={event.translation.summary ?? undefined}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
        metaSlot={
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-secondary">
            {event.isFeatured ? (
              <Badge variant="warm" className="gap-1">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                {dictionary.events.featuredBadge}
              </Badge>
            ) : null}
            {event.status === 'cancelled' ? (
              <Badge variant="closed">{dictionary.events.statuses.cancelled}</Badge>
            ) : null}
            <span className="inline-flex items-center gap-1.5 capitalize tabular-nums">
              <Calendar className="h-4 w-4 text-sky-400" aria-hidden="true" />
              {dayHeading}
            </span>
            {timeRange ? (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-4 w-4 text-sky-400" aria-hidden="true" />
                {timeRange}
              </span>
            ) : null}
          </div>
        }
        actions={
          <>
            <AddToCalendarButton
              event={{
                id: event.id,
                slug: event.slug,
                title: event.translation.title,
                description: event.translation.summary ?? event.translation.description,
                startsAt: event.startsAt,
                endsAt: event.endsAt,
                isAllDay: event.isAllDay,
                location: locationText || undefined,
                url: eventUrl,
              }}
              label={dictionary.events.addToCalendarCta}
            />

            {event.ticketUrl ? (
              <a
                href={event.ticketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName('primary', 'sm', 'rounded-xl')}
              >
                <span>{dictionary.events.ticketsCta}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </>
        }
      />

      <Container className="pt-8 sm:pt-10">
        <Link
          href={`/${locale}/evenimente`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{dictionary.events.backToEvents}</span>
        </Link>

        {showFallbackBanner ? <FallbackLocaleBanner dictionary={dictionary} /> : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <GlassPanel padding="lg" className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-primary">
                {dictionary.events.aboutHeading}
              </h2>
              <ArticleBody body={event.translation.description} />
            </GlassPanel>
          </div>

          <div className="lg:col-span-5">
            <GlassPanel padding="md" className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-primary">
                {dictionary.events.scheduleHeading}
              </h2>

              <dl className="space-y-3 text-sm">
                <div className="space-y-1">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {dictionary.events.whenLabel}
                  </dt>
                  <dd className="capitalize text-primary tabular-nums">{dayHeading}</dd>
                  {timeRange ? <dd className="text-secondary tabular-nums">{timeRange}</dd> : null}
                  <dd className="text-xs text-muted">{dictionary.events.timezoneLabel}</dd>
                </div>

                {event.venueName || event.venueAddress || event.translation.venueNote ? (
                  <div className="space-y-1 border-t border-white/10 pt-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                      {dictionary.events.venueLabel}
                    </dt>
                    <dd className="flex items-start gap-2 text-primary">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                      <div>
                        {event.venueName ? <p className="font-medium">{event.venueName}</p> : null}
                        {event.venueAddress ? (
                          <p className="text-secondary">{event.venueAddress}</p>
                        ) : null}
                        {event.translation.venueNote ? (
                          <p className="mt-1 text-xs text-muted">{event.translation.venueNote}</p>
                        ) : null}
                      </div>
                    </dd>
                  </div>
                ) : null}
              </dl>

              {event.latitude !== null && event.longitude !== null ? (
                <div className="pt-2">
                  <BusinessMiniMap
                    latitude={event.latitude}
                    longitude={event.longitude}
                    title={event.venueName ?? event.translation.title}
                    openInMapsLabel={dictionary.directory.openInMapsLabel}
                    openInOsmLabel={dictionary.directory.openInOsmLabel}
                  />
                </div>
              ) : null}
            </GlassPanel>
          </div>
        </div>
      </Container>
    </div>
  );
}
