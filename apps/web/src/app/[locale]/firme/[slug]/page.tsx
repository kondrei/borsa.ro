import { SlugSchema } from '@borsa/shared';
import { ArrowLeft, Globe, Mail, MapPin, Mountain, Phone, ShieldCheck, Star } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ArticleBody, FallbackLocaleBanner } from '@/components/features/content';
import {
  BusinessClaimWidget,
  BusinessMiniMap,
  OpeningHoursCard,
} from '@/components/features/directory';
import { AtmosphericHero } from '@/components/hero';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { Badge, Container, GlassPanel } from '@/components/ui';
import { getConditionsOverview, getPublishedBusinessBySlug } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import {
  buildAbsoluteLocalizedUrl,
  buildBreadcrumbJsonLd,
  buildLocalBusinessJsonLd,
  buildLocalizedMetadata,
} from '@/lib/seo';

export interface BusinessDetailPageProps {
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

  const lookup = await getPublishedBusinessBySlug(slug, locale);
  if (lookup.status !== 'found') {
    return {};
  }

  const { business } = lookup;
  const atmosphere = resolveAtmosphere();
  const hero = selectHeroForScreen('directory', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: `/firme/${business.slug}`,
    title: business.translation.seoTitle ?? business.translation.name,
    description:
      business.translation.seoDescription ??
      business.translation.shortDescription ??
      business.translation.description.slice(0, 160),
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: business.translation.name,
    modifiedTime: business.updatedAt,
  });
}

export default async function BusinessDetailPage({
  params,
  searchParams,
}: Readonly<BusinessDetailPageProps>): Promise<ReactNode> {
  const [{ locale, slug }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const parsedSlug = SlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const lookup = await getPublishedBusinessBySlug(parsedSlug.data, locale);

  if (lookup.status === 'not_found') {
    notFound();
  }

  if (lookup.status === 'error') {
    return (
      <Container className="py-16">
        <GlassPanel padding="lg" className="mx-auto max-w-2xl text-center">
          <h1 className="font-display text-2xl font-semibold text-primary">
            {dictionary.directory.unavailableTitle}
          </h1>
          <p className="mt-2 text-sm text-secondary">{dictionary.directory.unavailableDetail}</p>
          <Link
            href={`/${locale}/firme`}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-alpine)] hover:text-sky-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dictionary.directory.backToDirectory}
          </Link>
        </GlassPanel>
      </Container>
    );
  }

  const { business } = lookup;
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const conditionsResult = await getConditionsOverview({ noStore: hasDevOverride });
  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });
  const selectedHero = selectHeroForScreen('directory', atmosphere);

  const latitude = business.latitude ?? business.place?.latitude ?? null;
  const longitude = business.longitude ?? business.place?.longitude ?? null;
  const typeLabel = dictionary.directory.businessTypes[business.businessType];
  const showFallbackBanner = locale !== 'ro' && business.isFallbackLocale;

  const localBusinessJsonLd = buildLocalBusinessJsonLd(business, locale, selectedHero.src);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    {
      name: dictionary.directory.breadcrumbs.home,
      url: buildAbsoluteLocalizedUrl(locale, ''),
    },
    {
      name: dictionary.directory.breadcrumbs.directory,
      url: buildAbsoluteLocalizedUrl(locale, '/firme'),
    },
    {
      name: business.translation.name,
      url: buildAbsoluteLocalizedUrl(locale, `/firme/${business.slug}`),
    },
  ]);

  return (
    <div className="pb-16">
      <JsonLdScript data={localBusinessJsonLd} />
      <JsonLdScript data={breadcrumbJsonLd} />

      <AtmosphericHero
        screenKey="directory"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={typeLabel}
        title={business.translation.name}
        subtitle={business.translation.shortDescription ?? undefined}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
        metaSlot={
          <div className="flex flex-wrap items-center gap-2">
            {business.isFeatured ? (
              <Badge variant="warm" className="gap-1">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                {dictionary.directory.featuredBadge}
              </Badge>
            ) : null}
            {business.isVerified ? (
              <Badge variant="open" className="gap-1">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {dictionary.directory.verifiedBadge}
              </Badge>
            ) : null}
            {business.ownerId !== null ? (
              <Badge variant="alpine">{dictionary.directory.claimedBadge}</Badge>
            ) : null}
            {business.priceTier !== null ? (
              <Badge variant="neutral" className="tabular-nums">
                {dictionary.directory.priceTierLabel}: {'€'.repeat(business.priceTier)}
              </Badge>
            ) : null}
          </div>
        }
      />

      <Container className="pt-8 sm:pt-10">
        <Link
          href={`/${locale}/firme`}
          className="mb-6 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{dictionary.directory.backToDirectory}</span>
        </Link>

        {showFallbackBanner ? <FallbackLocaleBanner dictionary={dictionary} /> : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main description + structured openingHours */}
          <div className="space-y-6 lg:col-span-7">
            <GlassPanel padding="lg" className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-primary">
                {dictionary.directory.aboutHeading}
              </h2>
              <ArticleBody body={business.translation.description} />
            </GlassPanel>

            <OpeningHoursCard
              openingHours={business.openingHours}
              labels={dictionary.directory.openingHours}
            />
          </div>

          {/* Location, contact, mini-map, and Business Claim widget */}
          <div className="space-y-6 lg:col-span-5">
            <GlassPanel padding="md" className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-primary">
                {dictionary.directory.locationContactHeading}
              </h2>

              <div className="space-y-2.5 text-sm">
                <p className="flex items-start gap-2.5 text-secondary">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                  <span>{business.address}</span>
                </p>

                {business.place ? (
                  <p className="flex items-center gap-2.5 text-xs text-muted tabular-nums">
                    <Mountain className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <span>
                      {dictionary.directory.placeLinkedLabel}: {business.place.name}
                      {business.place.elevationMeters !== null
                        ? ` (${business.place.elevationMeters} ${dictionary.directory.elevationSuffix})`
                        : ''}
                    </span>
                  </p>
                ) : null}

                {business.phone ? (
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <a
                      href={`tel:${business.phone}`}
                      className="text-secondary hover:text-primary tabular-nums"
                    >
                      {business.phone}
                    </a>
                  </p>
                ) : null}

                {business.email ? (
                  <p className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <a
                      href={`mailto:${business.email}`}
                      className="text-secondary hover:text-primary break-all"
                    >
                      {business.email}
                    </a>
                  </p>
                ) : null}

                {business.websiteUrl ? (
                  <p className="flex items-center gap-2.5">
                    <Globe className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <a
                      href={business.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent-alpine)] hover:text-sky-300 break-all"
                    >
                      {business.websiteUrl}
                    </a>
                  </p>
                ) : null}
              </div>

              {latitude !== null && longitude !== null ? (
                <div className="pt-2">
                  <BusinessMiniMap
                    latitude={latitude}
                    longitude={longitude}
                    title={business.translation.name}
                    openInMapsLabel={dictionary.directory.openInMapsLabel}
                    openInOsmLabel={dictionary.directory.openInOsmLabel}
                  />
                </div>
              ) : null}
            </GlassPanel>

            <BusinessClaimWidget
              locale={locale}
              businessId={business.id}
              businessSlug={business.slug}
              ownerId={business.ownerId}
              labels={dictionary.directory.claim}
            />
          </div>
        </div>
      </Container>
    </div>
  );
}
