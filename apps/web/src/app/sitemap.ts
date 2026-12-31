import type { MetadataRoute } from 'next';
import {
  listCategories,
  listPublishedArticles,
  listPublishedBusinesses,
  listPublishedEvents,
  listTags,
} from '@/lib/api';
import { CONTENT_LOCALES } from '@/lib/i18n';
import { buildAbsoluteLocalizedUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const locale of CONTENT_LOCALES) {
    entries.push(
      {
        url: buildAbsoluteLocalizedUrl(locale, ''),
        lastModified: now,
        changeFrequency: 'hourly',
        priority: 1,
      },
      {
        url: buildAbsoluteLocalizedUrl(locale, '/conditii'),
        lastModified: now,
        changeFrequency: 'hourly',
        priority: 0.9,
      },
      {
        url: buildAbsoluteLocalizedUrl(locale, '/ghid'),
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.85,
      },
      {
        url: buildAbsoluteLocalizedUrl(locale, '/firme'),
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.85,
      },
      {
        url: buildAbsoluteLocalizedUrl(locale, '/evenimente'),
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.85,
      },
      {
        url: buildAbsoluteLocalizedUrl(locale, '/comunitate'),
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.8,
      },
    );
  }

  try {
    const [articlesResult, categories, tags, businessesResult, eventsResult] = await Promise.all([
      listPublishedArticles({ locale: 'ro', page: 1, limit: 50 }, { timeoutMs: 3000 }),
      listCategories({ timeoutMs: 3000 }),
      listTags({ timeoutMs: 3000 }),
      listPublishedBusinesses({ locale: 'ro', page: 1, limit: 50 }, { timeoutMs: 3000 }),
      listPublishedEvents({ locale: 'ro', page: 1, limit: 50 }, { timeoutMs: 3000 }),
    ]);

    for (const article of articlesResult?.items ?? []) {
      const updated = new Date(article.updatedAt);
      for (const locale of CONTENT_LOCALES) {
        entries.push({
          url: buildAbsoluteLocalizedUrl(locale, `/ghid/${article.slug}`),
          lastModified: Number.isNaN(updated.getTime()) ? now : updated,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    }

    for (const category of categories) {
      const updated = new Date(category.updatedAt);
      for (const locale of CONTENT_LOCALES) {
        entries.push({
          url: buildAbsoluteLocalizedUrl(locale, `/ghid/categorii/${category.slug}`),
          lastModified: Number.isNaN(updated.getTime()) ? now : updated,
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
    }

    for (const tag of tags) {
      const updated = new Date(tag.updatedAt);
      for (const locale of CONTENT_LOCALES) {
        entries.push({
          url: buildAbsoluteLocalizedUrl(locale, `/ghid/etichete/${tag.slug}`),
          lastModified: Number.isNaN(updated.getTime()) ? now : updated,
          changeFrequency: 'weekly',
          priority: 0.65,
        });
      }
    }

    for (const business of businessesResult?.items ?? []) {
      const updated = new Date(business.updatedAt);
      for (const locale of CONTENT_LOCALES) {
        entries.push({
          url: buildAbsoluteLocalizedUrl(locale, `/firme/${business.slug}`),
          lastModified: Number.isNaN(updated.getTime()) ? now : updated,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    }

    for (const eventItem of eventsResult?.items ?? []) {
      const updated = new Date(eventItem.updatedAt);
      for (const locale of CONTENT_LOCALES) {
        entries.push({
          url: buildAbsoluteLocalizedUrl(locale, `/evenimente/${eventItem.slug}`),
          lastModified: Number.isNaN(updated.getTime()) ? now : updated,
          changeFrequency: 'daily',
          priority: 0.8,
        });
      }
    }
  } catch {
    // Graceful static-build fallback when the backend API is unreachable
  }

  return entries;
}
