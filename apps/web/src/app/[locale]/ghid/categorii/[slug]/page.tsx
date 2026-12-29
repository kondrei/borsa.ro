import { SlugSchema } from '@borsa/shared';
import { ArrowLeft, BookOpen } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  ArticleCard,
  PaginationNav,
  getLocalizedCategoryName,
} from '@/components/features/content';
import { AtmosphericHero } from '@/components/hero';
import { Container, GlassPanel } from '@/components/ui';
import { getConditionsOverview, listCategories, listPublishedArticles } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface CategoryPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{
    page?: string | string[] | undefined;
    atmosphere?: string | string[] | undefined;
  }>;
}

function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    return 1;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || !SlugSchema.safeParse(slug).success) {
    return {};
  }

  const categories = await listCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) {
    return {};
  }

  const dictionary = getDictionary(locale);
  const name = getLocalizedCategoryName(category, locale);
  const atmosphere = resolveAtmosphere();
  const hero = selectHeroForScreen('category', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: `/ghid/categorii/${category.slug}`,
    title: `${name} — ${dictionary.content.guidesTitle}`,
    description: category.descriptionRo ?? dictionary.seo.guidesDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: Readonly<CategoryPageProps>): Promise<ReactNode> {
  const [{ locale, slug }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const parsedSlug = SlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const page = parsePage(resolvedSearch.page);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [categories, conditionsResult, articlesResult] = await Promise.all([
    listCategories(),
    getConditionsOverview({ noStore: hasDevOverride }),
    listPublishedArticles({
      locale,
      page,
      limit: 12,
      categorySlug: parsedSlug.data,
    }),
  ]);

  const category = categories.find((item) => item.slug === parsedSlug.data);
  if (!category) {
    notFound();
  }

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });
  const categoryName = getLocalizedCategoryName(category, locale);

  return (
    <div className="pb-16">
      <AtmosphericHero
        screenKey="category"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={dictionary.content.categoryEyebrow}
        title={categoryName}
        subtitle={category.descriptionRo ?? dictionary.content.guidesSubtitle}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
      />

      <section className="pt-6 sm:pt-8">
        <Container className="space-y-6">
          <Link
            href={`/${locale}/ghid`}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{dictionary.content.backToGuides}</span>
          </Link>

          {!articlesResult ? (
            <GlassPanel padding="lg" className="text-center">
              <p className="font-display text-lg font-semibold text-primary">
                {dictionary.content.unavailableTitle}
              </p>
              <p className="mt-1 text-sm text-secondary">{dictionary.content.unavailableDetail}</p>
            </GlassPanel>
          ) : articlesResult.items.length === 0 ? (
            <GlassPanel padding="lg" className="flex flex-col items-center text-center">
              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
              >
                <BookOpen className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-semibold text-primary">
                {dictionary.content.emptyTitle}
              </h2>
              <p className="mt-1 max-w-md text-sm text-secondary">
                {dictionary.content.emptyDetail}
              </p>
            </GlassPanel>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                {articlesResult.items.map((article, index) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    locale={locale}
                    dictionary={dictionary}
                    priority={index < 3}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                ))}
              </div>

              <PaginationNav
                meta={articlesResult.meta}
                basePath={`/${locale}/ghid/categorii/${category.slug}`}
                dictionary={dictionary}
              />
            </>
          )}
        </Container>
      </section>
    </div>
  );
}
