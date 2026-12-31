import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { MyPostsManager } from '@/components/features/community';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container } from '@/components/ui';
import { requireAuth } from '@/lib/auth/server-session';
import { getCommunityDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export interface MyPostsPageProps {
  params: Promise<{ locale: string }>;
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
    pathname: '/account/postari',
    title: dictionary.seo.myPostsTitle,
    description: dictionary.seo.myPostsDescription,
    noIndex: true,
  });
}

export default async function MyPostsPage({
  params,
}: Readonly<MyPostsPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireAuth(locale, `/${locale}/account/postari`);

  const dictionary = getCommunityDictionary(locale);

  return (
    <PageHero imageSrc={PAGE_HERO_IMAGES.community} variant="backdrop" height="md">
      <Container className="max-w-4xl">
        <div className="mb-6">
          <Badge variant="alpine" dot className="mb-3">
            {dictionary.myPosts.eyebrow}
          </Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {dictionary.myPosts.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-200/90 sm:text-base">
            {dictionary.myPosts.subtitle}
          </p>
        </div>

        <MyPostsManager
          locale={locale}
          labels={{
            myPosts: dictionary.myPosts,
            kinds: dictionary.kinds,
            statuses: dictionary.statuses,
            composer: {
              titleLabel: dictionary.composer.titleLabel,
              bodyLabel: dictionary.composer.bodyLabel,
              locationLabel: dictionary.composer.locationLabel,
              priceLabel: dictionary.composer.priceLabel,
              validationSummary: dictionary.composer.validationSummary,
            },
          }}
        />
      </Container>
    </PageHero>
  );
}
