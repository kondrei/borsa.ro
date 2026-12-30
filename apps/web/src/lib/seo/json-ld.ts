import type { ArticleResponse, BusinessListingResponse, EventResponse } from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n';
import { buildAbsoluteAssetUrl, buildAbsoluteLocalizedUrl } from './metadata';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

/**
 * Safely serializes JSON-LD for embedding inside a `<script type="application/ld+json">` tag.
 * Escapes `<` to `\u003c` so `</script>` sequences can never break out of the script element.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

export function buildWebSiteJsonLd(
  locale: ContentLocale,
  description: string,
): Record<string, unknown> {
  const url = buildAbsoluteLocalizedUrl(locale, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'BORȘA.RO',
    url,
    inLanguage: locale,
    description,
    publisher: {
      '@type': 'Organization',
      name: 'BORȘA.RO',
      url: buildAbsoluteLocalizedUrl('ro', ''),
    },
  };
}

export function buildBreadcrumbJsonLd(items: readonly BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildArticleJsonLd(
  article: ArticleResponse,
  locale: ContentLocale,
  imagePath: string,
): Record<string, unknown> {
  const url = buildAbsoluteLocalizedUrl(locale, `/ghid/${article.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.translation.seoTitle ?? article.translation.title,
    description:
      article.translation.seoDescription ??
      article.translation.excerpt ??
      article.translation.title,
    inLanguage: article.resolvedLocale,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    url,
    image: [buildAbsoluteAssetUrl(imagePath)],
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    dateModified: article.updatedAt,
    publisher: {
      '@type': 'Organization',
      name: 'BORȘA.RO',
      url: buildAbsoluteLocalizedUrl('ro', ''),
    },
    ...(article.tags.length > 0
      ? { keywords: article.tags.map((tag) => tag.name).join(', ') }
      : {}),
  };
}

const PRICE_RANGE_MAP: Record<number, string> = {
  1: '$',
  2: '$$',
  3: '$$$',
  4: '$$$$',
};

export function buildLocalBusinessJsonLd(
  business: BusinessListingResponse,
  locale: ContentLocale,
  imagePath: string,
): Record<string, unknown> {
  const url = buildAbsoluteLocalizedUrl(locale, `/firme/${business.slug}`);
  const lat = business.latitude ?? business.place?.latitude ?? null;
  const lng = business.longitude ?? business.place?.longitude ?? null;

  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.translation.name,
    description:
      business.translation.seoDescription ??
      business.translation.shortDescription ??
      business.translation.description.slice(0, 240),
    url,
    image: [buildAbsoluteAssetUrl(imagePath)],
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address,
      addressLocality: 'Borșa',
      addressRegion: 'Maramureș',
      addressCountry: 'RO',
    },
    ...(lat !== null && lng !== null
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: lat,
            longitude: lng,
          },
        }
      : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(business.email ? { email: business.email } : {}),
    ...(business.websiteUrl ? { sameAs: [business.websiteUrl] } : {}),
    ...(business.priceTier !== null && PRICE_RANGE_MAP[business.priceTier]
      ? { priceRange: PRICE_RANGE_MAP[business.priceTier] }
      : {}),
  };
}

export function buildEventJsonLd(
  event: EventResponse,
  locale: ContentLocale,
  imagePath: string,
): Record<string, unknown> {
  const url = buildAbsoluteLocalizedUrl(locale, `/evenimente/${event.slug}`);
  const eventStatusUrl =
    event.status === 'cancelled'
      ? 'https://schema.org/EventCancelled'
      : 'https://schema.org/EventScheduled';

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.translation.title,
    description: event.translation.summary ?? event.translation.description.slice(0, 240),
    startDate: event.startsAt,
    endDate: event.endsAt,
    eventStatus: eventStatusUrl,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    inLanguage: event.resolvedLocale,
    url,
    image: [buildAbsoluteAssetUrl(imagePath)],
    location: {
      '@type': 'Place',
      name: event.venueName ?? 'Borșa, Maramureș',
      address: {
        '@type': 'PostalAddress',
        streetAddress: event.venueAddress ?? 'Borșa',
        addressLocality: 'Borșa',
        addressRegion: 'Maramureș',
        addressCountry: 'RO',
      },
      ...(event.latitude !== null && event.longitude !== null
        ? {
            geo: {
              '@type': 'GeoCoordinates',
              latitude: event.latitude,
              longitude: event.longitude,
            },
          }
        : {}),
    },
    ...(event.ticketUrl
      ? {
          offers: {
            '@type': 'Offer',
            url: event.ticketUrl,
          },
        }
      : {}),
    organizer: {
      '@type': 'Organization',
      name: 'BORȘA.RO',
      url: buildAbsoluteLocalizedUrl(locale, ''),
    },
  };
}
