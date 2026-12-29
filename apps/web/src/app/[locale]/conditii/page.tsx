import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ConditionsDetailGrid } from '@/components/features/conditions';
import { AtmosphericHero } from '@/components/hero';
import { Container } from '@/components/ui';
import { getConditionsOverview } from '@/lib/api';
import { resolveAtmosphere, selectHeroForScreen } from '@/lib/atmosphere';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface ConditionsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ atmosphere?: string | string[] | undefined }>;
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
  const hero = selectHeroForScreen('conditions', atmosphere);

  return buildLocalizedMetadata({
    locale,
    pathname: '/conditii',
    title: dictionary.seo.conditionsTitle,
    description: dictionary.seo.conditionsDescription,
    ogType: 'website',
    imagePath: hero.src,
    imageAlt: hero.alt[locale],
  });
}

export default async function ConditionsPage({
  params,
  searchParams,
}: Readonly<ConditionsPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const hasDevOverride =
    process.env.NODE_ENV !== 'production' && resolvedSearch.atmosphere !== undefined;

  const conditionsResult = await getConditionsOverview({ noStore: hasDevOverride });
  const overview = conditionsResult.ok ? conditionsResult.data : null;
  const atmosphere = resolveAtmosphere({
    conditions: overview,
    overrideParam: resolvedSearch.atmosphere,
  });

  return (
    <div className="pb-16">
      <AtmosphericHero
        screenKey="conditions"
        atmosphere={atmosphere}
        locale={locale}
        height="banner"
        priority
        eyebrow={dictionary.conditions.pageEyebrow}
        title={dictionary.conditions.pageTitle}
        subtitle={dictionary.conditions.pageSubtitle}
        photoCreditPrefix={dictionary.atmosphere.photoCreditPrefix}
        devOverrideLabel={dictionary.atmosphere.devOverrideBadge}
      />

      <section className="pt-6 sm:pt-8">
        <Container>
          <ConditionsDetailGrid overview={overview} locale={locale} dictionary={dictionary} />
        </Container>
      </section>
    </div>
  );
}
