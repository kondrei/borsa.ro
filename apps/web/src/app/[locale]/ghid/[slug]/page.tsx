import { SlugSchema } from '@borsa/shared';
import { ArrowLeft, Calendar, Clock, Tag } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { formatBucharestDate } from '@/components/features/conditions';
import {
  ArticleBody,
  ArticleCard,
  FallbackLocaleBanner,
  estimateReadingTimeMinutes,
  getLocalizedCategoryName,
} from '@/components/features/content';
import { AtmosphericHero } from '@/components/hero';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { Badge, Container, GlassPanel } from '@/components/ui';
import { getConditionsOverview, listPublishedArticles, resolveArticleBySlug } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import {
  buildAbsoluteLocalizedUrl,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildLocalizedMetadata,
} from '@/lib/seo';

export interface ArticleDetailPageProps {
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

  const lookup = await resolveArticleBySlug(slug, locale);
  if (lookup.status !== 'found') {
    return {};
  }

  const { article } = lookup;
  const atmosphere = resolveAtmosphere();
  const hero = selectHeroForScreen('guides', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: `/ghid/${article.slug}`,
    title: article.translation.seoTitle ?? article.translation.title,
    description:
      article.translation.seoDescription ??
      article.translation.excerpt ??
      article.translation.title,
    ogType: 'article',
    imagePath: hero.src,
    imageAlt: article.translation.title,
    publishedTime: article.publishedAt ?? undefined,
    modifiedTime: article.updatedAt,
    tags: article.tags.map((tag) => tag.name),
  });
}

export default async function ArticleDetailPage({
  params,
  searchParams,
}: Readonly<ArticleDetailPageProps>): Promise<ReactNode> {
  const [{ locale, slug }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const parsedSlug = SlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const lookup = await resolveArticleBySlug(parsedSlug.data, locale);

  if (lookup.status === 'not_found') {
    notFound();
  }

  if (lookup.status === 'redirect') {
    const validTarget = SlugSchema.safeParse(lookup.toSlug);
    if (!validTarget.success || validTarget.data === parsedSlug.data) {
      notFound();
    }
    permanentRedirect(`/${locale}/ghid/${validTarget.data}`);
  }

  if (lookup.status === 'error') {
    return (
      <Container className="py-16">
        <GlassPanel padding="lg" className="mx-auto max-w-2xl text-center">
          <h1 className="font-display text-2xl font-semibold text-primary">
            {dictionary.content.unavailableTitle}
          </h1>
          <p className="mt-2 text-sm text-secondary">{dictionary.content.unavailableDetail}</p>
          <Link
            href={`/${locale}/ghid`}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-alpine)] hover:text-sky-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dictionary.content.backToGuides}
          </Link>
        </GlassPanel>
      </Container>
    );
  }

  const { article } = lookup;
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [conditionsResult, relatedResult] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    listPublishedArticles({
      locale,
      page: 1,
      limit: 4,
      categorySlug: article.category?.slug,
    }),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });
  const selectedHero = selectHeroForScreen('guides', atmosphere);

  const relatedArticles = (relatedResult?.items ?? [])
    .filter((candidate) => candidate.id !== article.id)
    .slice(0, 3);

  const readingMinutes = estimateReadingTimeMinutes(article.translation.body);
  const categoryName = article.category
    ? getLocalizedCategoryName(article.category, locale)
    : undefined;
  const publishedDate = article.publishedAt
    ? formatBucharestDate(article.publishedAt, locale)
    : formatBucharestDate(article.createdAt, locale);

  const showFallbackBanner = locale !== 'ro' && article.isFallbackLocale;

  const articleJsonLd = buildArticleJsonLd(article, locale, selectedHero.src);
  const breadcrumbItems = [
    {
      name: dictionary.content.breadcrumbs.home,
      url: buildAbsoluteLocalizedUrl(locale, ''),
    },
    {
      name: dictionary.content.breadcrumbs.guides,
      url: buildAbsoluteLocalizedUrl(locale, '/ghid'),
    },
    ...(article.category && categoryName
      ? [
          {
            name: categoryName,
            url: buildAbsoluteLocalizedUrl(locale, `/ghid/categorii/${article.category.slug}`),
          },
        ]
      : []),
    {
      name: article.translation.title,
      url: buildAbsoluteLocalizedUrl(locale, `/ghid/${article.slug}`),
    },
  ];
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbItems);

  return (
    <article className="pb-16">
      <JsonLdScript data={articleJsonLd} />
      <JsonLdScript data={breadcrumbJsonLd} />

      <AtmosphericHero
        screenKey="guides"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={categoryName}
        title={article.translation.title}
        subtitle={article.translation.excerpt ?? undefined}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
        metaSlot={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-secondary">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>
                {dictionary.content.publishedOnLabel}: {publishedDate}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>
                {readingMinutes} {dictionary.content.readingTimeSuffix}
              </span>
            </span>
            {article.category && categoryName ? (
              <Link
                href={`/${locale}/ghid/categorii/${article.category.slug}`}
                className="font-medium text-[var(--accent-alpine)] hover:text-sky-300"
              >
                {categoryName}
              </Link>
            ) : null}
          </div>
        }
      />

      <Container className="pt-8 sm:pt-10">
        <div className="mx-auto max-w-3xl">
          <Link
            href={`/${locale}/ghid`}
            className="mb-6 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{dictionary.content.backToGuides}</span>
          </Link>

          {showFallbackBanner ? <FallbackLocaleBanner dictionary={dictionary} /> : null}

          <ArticleBody body={article.translation.body} />

          {article.tags.length > 0 ? (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-white/10 pt-6">
              {article.tags.map((tag) => (
                <Link key={tag.id} href={`/${locale}/ghid/etichete/${tag.slug}`}>
                  <Badge
                    variant="neutral"
                    className="gap-1.5 transition-colors hover:border-sky-400/40 hover:text-primary"
                  >
                    <Tag className="h-3 w-3 text-sky-400" aria-hidden="true" />
                    {tag.name}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        {relatedArticles.length > 0 ? (
          <section
            aria-label={dictionary.content.relatedHeading}
            className="mt-14 border-t border-white/10 pt-10"
          >
            <h2 className="mb-5 font-display text-2xl font-semibold tracking-tight text-slate-50">
              {dictionary.content.relatedHeading}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {relatedArticles.map((related) => (
                <ArticleCard
                  key={related.id}
                  article={related}
                  locale={locale}
                  dictionary={dictionary}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </article>
  );
}
