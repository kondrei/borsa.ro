import type { ArticleResponse } from '@borsa/shared';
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
