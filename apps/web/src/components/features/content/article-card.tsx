import type { ArticleResponse, CategoryResponse } from '@borsa/shared';
import type { ReactNode } from 'react';
import { PhotoCard } from '@/components/ui/photo-card';
import type { ContentLocale, ShellDictionary } from '@/lib/i18n';
import { estimateReadingTimeMinutes } from './article-body';

export interface ArticleCardProps {
  article: ArticleResponse;
  locale: ContentLocale;
  dictionary: ShellDictionary;
  imageSrc?: string | undefined;
  priority?: boolean | undefined;
  sizes?: string | undefined;
}

const FALLBACK_ARTICLE_IMAGES = [
  '/images/heroes/cascada-clear-day-summer.jpg',
  '/images/heroes/pietrosul-clear-day-winter.jpg',
  '/images/heroes/valley-clear-dusk-autumn.jpg',
  '/images/heroes/rodna-clear-day-spring.jpg',
  '/images/heroes/pietrosul-clear-dawn-summer.jpg',
  '/images/heroes/slopes-snow-night-winter.jpg',
] as const;

export function getLocalizedCategoryName(
  category: CategoryResponse,
  locale: ContentLocale,
): string {
  if (locale === 'en' && category.nameEn) {
    return category.nameEn;
  }
  if (locale === 'it' && category.nameIt) {
    return category.nameIt;
  }
  return category.nameRo;
}

export function pickArticleFallbackImage(articleId: number): string {
  const index = Math.abs(articleId) % FALLBACK_ARTICLE_IMAGES.length;
  return FALLBACK_ARTICLE_IMAGES[index] ?? FALLBACK_ARTICLE_IMAGES[0];
}

export function ArticleCard({
  article,
  locale,
  dictionary,
  imageSrc,
  priority = false,
  sizes,
}: Readonly<ArticleCardProps>): ReactNode {
  const categoryLabel = article.category
    ? getLocalizedCategoryName(article.category, locale)
    : undefined;
  const readingMinutes = estimateReadingTimeMinutes(article.translation.body);
  const metric = `${readingMinutes} ${dictionary.content.readingTimeSuffix}`;
  const resolvedImage = imageSrc ?? pickArticleFallbackImage(article.id);

  return (
    <PhotoCard
      title={article.translation.title}
      subtitle={article.translation.excerpt ?? undefined}
      imageSrc={resolvedImage}
      imageAlt={article.translation.title}
      badge={categoryLabel}
      badgeVariant="alpine"
      metric={metric}
      href={`/${locale}/ghid/${article.slug}`}
      priority={priority}
      sizes={sizes}
    />
  );
}
