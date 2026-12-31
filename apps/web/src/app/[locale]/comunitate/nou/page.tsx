import { CommunityPostKindSchema } from '@borsa/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { CommunityPostComposer } from '@/components/features/community';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container } from '@/components/ui';
import { requireAuth } from '@/lib/auth/server-session';
import { getCommunityDictionary, getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export interface NewCommunityPostPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string | string[] | undefined }>;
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
  const dictionary = getCommunityDictionary(locale);
  return buildLocalizedMetadata({
    locale,
    pathname: '/comunitate/nou',
    title: dictionary.seo.composerTitle,
    description: dictionary.seo.composerDescription,
    noIndex: true,
  });
}

export default async function NewCommunityPostPage({
  params,
  searchParams,
}: Readonly<NewCommunityPostPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireAuth(locale, `/${locale}/comunitate/nou`);

  const dictionary = getCommunityDictionary(locale);
  const dashboardDictionary = getDashboardDictionary(locale);
  const rawKind = Array.isArray(resolvedSearch.kind) ? resolvedSearch.kind[0] : resolvedSearch.kind;
  const parsedKind = rawKind ? CommunityPostKindSchema.safeParse(rawKind) : null;

  return (
    <PageHero imageSrc={PAGE_HERO_IMAGES.community} variant="backdrop" height="md">
      <Container className="max-w-3xl">
        <div className="mb-6">
          <Badge variant="alpine" dot className="mb-3">
            {dictionary.composer.eyebrow}
          </Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {dictionary.composer.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-200/90 sm:text-base">
            {dictionary.composer.subtitle}
          </p>
        </div>

        <CommunityPostComposer
          locale={locale}
          initialKind={parsedKind?.success ? parsedKind.data : undefined}
          mediaLabels={dashboardDictionary.media}
          labels={{
            composer: dictionary.composer,
            kinds: dictionary.kinds,
            kindDescriptions: dictionary.kindDescriptions,
          }}
        />
      </Container>
    </PageHero>
  );
}
