import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { NewsletterPreferencesClient } from '@/components/features/newsletter';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container } from '@/components/ui';
import { getDictionary, getNewsletterDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface NewsletterPreferencesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] | undefined }>;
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
  const dictionary = getNewsletterDictionary(locale);
  return buildLocalizedMetadata({
    locale,
    pathname: '/newsletter/preferences',
    title: dictionary.preferences.seoTitle,
    description: dictionary.preferences.seoDescription,
    noIndex: true,
  });
}

export default async function NewsletterPreferencesPage({
  params,
  searchParams,
}: Readonly<NewsletterPreferencesPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const newsletterDict = getNewsletterDictionary(locale);
  const shellDict = getDictionary(locale);
  const rawToken = Array.isArray(resolvedSearch.token)
    ? resolvedSearch.token[0]
    : resolvedSearch.token;

  return (
    <PageHero imageSrc={PAGE_HERO_IMAGES.twilight} variant="backdrop" height="md">
      <Container className="max-w-xl">
        <Badge variant="alpine" dot className="mb-3">
          {newsletterDict.preferences.eyebrow}
        </Badge>
        <NewsletterPreferencesClient
          locale={locale}
          token={rawToken ?? null}
          labels={{
            preferences: newsletterDict.preferences,
            topics: newsletterDict.topics,
            topicDescriptions: newsletterDict.topicDescriptions,
            localeNames: shellDict.localeSwitcher.names,
          }}
        />
      </Container>
    </PageHero>
  );
}
