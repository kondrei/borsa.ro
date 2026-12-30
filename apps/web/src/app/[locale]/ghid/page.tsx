import { SlugSchema } from '@borsa/shared';
import { BookOpen } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ArticleCard, ContentFilters, PaginationNav } from '@/components/features/content';
import { AtmosphericHero } from '@/components/hero';
import { buttonClassName, Container, GlassPanel } from '@/components/ui';
import { getConditionsOverview, listCategories, listPublishedArticles, listTags } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface GuidesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    page?: string | string[] | undefined;
    category?: string | string[] | undefined;
    tag?: string | string[] | undefined;
    atmosphere?: string | string[] | undefined;
  }>;
}

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parsePositivePage(raw: string | undefined): number {
  if (!raw) {
    return 1;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

function parseOptionalSlug(raw: string | undefined): string | undefined {
  if (!raw) {
    return undefined;
  }
  const parsed = SlugSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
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
  const hero = selectHeroForScreen('guides', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: '/ghid',
    title: dictionary.seo.guidesTitle,
    description: dictionary.seo.guidesDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function GuidesPage({
  params,
  searchParams,
}: Readonly<GuidesPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const page = parsePositivePage(firstQueryValue(resolvedSearch.page));
  const categorySlug = parseOptionalSlug(firstQueryValue(resolvedSearch.category));
  const tagSlug = parseOptionalSlug(firstQueryValue(resolvedSearch.tag));
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const [conditionsResult, articlesResult, categories, tags] = await Promise.all([
    getConditionsOverview({ noStore: hasDevOverride }),
    listPublishedArticles({
      locale,
      page,
      limit: 12,
      categorySlug,
      tagSlug,
    }),
    listCategories(),
    listTags(),
  ]);

  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  return (
    <div className="pb-16">
      <AtmosphericHero
        screenKey="guides"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={dictionary.content.guidesEyebrow}
        title={dictionary.content.guidesTitle}
        subtitle={dictionary.content.guidesSubtitle}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
      />

      <section className="pt-6 sm:pt-8">
        <Container className="space-y-6">
          <ContentFilters
            locale={locale}
            labels={{
              categoriesLabel: dictionary.content.categoriesLabel,
              tagsLabel: dictionary.content.tagsLabel,
              clearFilters: dictionary.content.clearFilters,
              allCategories: dictionary.content.allCategories,
              allTags: dictionary.content.allTags,
              showMore: dictionary.content.showMore,
              showLess: dictionary.content.showLess,
            }}
            categories={categories}
            tags={tags}
            activeCategorySlug={categorySlug}
            activeTagSlug={tagSlug}
          />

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
              {categorySlug || tagSlug ? (
                <Link
                  href={`/${locale}/ghid`}
                  className={buttonClassName('glass', 'sm', 'mt-5 rounded-xl text-primary')}
                >
                  {dictionary.content.clearFilters}
                </Link>
              ) : null}
            </GlassPanel>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                {articlesResult.items.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    locale={locale}
                    dictionary={dictionary}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                ))}
              </div>

              <PaginationNav
                meta={articlesResult.meta}
                basePath={`/${locale}/ghid`}
                queryParams={{
                  category: categorySlug,
                  tag: tagSlug,
                }}
                dictionary={dictionary}
              />
            </>
          )}
        </Container>
      </section>
    </div>
  );
}
