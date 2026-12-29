import type { ArticleResponse } from '@borsa/shared';
import { describe, expect, it } from 'vitest';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildLocalizedMetadata,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from '@/lib/seo';

describe('SEO Metadata & JSON-LD Builders', () => {
  it('builds canonical and hreflang alternates for ro, en, it, and x-default', () => {
    const metadata = buildLocalizedMetadata({
      locale: 'en',
      pathname: '/conditii',
      title: 'Borșa Live Conditions',
      description: 'Live weather and road updates.',
      ogType: 'website',
    });

    expect(metadata.alternates?.canonical).toBe('https://borsa.ro/en/conditii');
    expect(metadata.alternates?.languages).toEqual({
      ro: 'https://borsa.ro/ro/conditii',
      en: 'https://borsa.ro/en/conditii',
      it: 'https://borsa.ro/it/conditii',
      'x-default': 'https://borsa.ro/ro/conditii',
    });
    expect(metadata.openGraph?.title).toBe('Borșa Live Conditions');
    expect(metadata.twitter?.title).toBe('Borșa Live Conditions');
  });

  it('escapes < characters in serialized JSON-LD to prevent script tag breakout', () => {
    const serialized = serializeJsonLd({
      '@type': 'Article',
      headline: 'Safe </script><script>alert(1)</script> Title',
    });

    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script>');
  });

  it('builds WebSite, BreadcrumbList, and Article JSON-LD payloads', () => {
    const website = buildWebSiteJsonLd('ro', 'Portal Borșa');
    expect(website['@type']).toBe('WebSite');
    expect(website.inLanguage).toBe('ro');

    const breadcrumb = buildBreadcrumbJsonLd([
      { name: 'Acasă', url: 'http://localhost:3000/ro' },
      { name: 'Ghid', url: 'http://localhost:3000/ro/ghid' },
    ]);
    expect(breadcrumb['@type']).toBe('BreadcrumbList');

    const article: ArticleResponse = {
      id: 7,
      slug: 'cascada-cailor',
      status: 'published',
      authorId: 1,
      category: null,
      coverMediaId: null,
      tags: [],
      requestedLocale: 'ro',
      resolvedLocale: 'ro',
      isFallbackLocale: false,
      availableLocales: ['ro'],
      translation: {
        id: 11,
        locale: 'ro',
        title: 'Cascada Cailor',
        excerpt: 'Traseu montan spre Cascada Cailor.',
        body: 'Descriere detaliată.',
        seoTitle: null,
        seoDescription: null,
        createdAt: '2026-06-01T10:00:00.000Z',
        updatedAt: '2026-06-02T10:00:00.000Z',
      },
      publishedAt: '2026-06-01T12:00:00.000Z',
      archivedAt: null,
      version: 1,
      createdAt: '2026-06-01T10:00:00.000Z',
      updatedAt: '2026-06-02T10:00:00.000Z',
    };

    const articleLd = buildArticleJsonLd(
      article,
      'ro',
      '/images/heroes/cascada-clear-day-summer.jpg',
    );
    expect(articleLd['@type']).toBe('Article');
    expect(articleLd.headline).toBe('Cascada Cailor');
  });
});
