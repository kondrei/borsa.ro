import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { NewsletterConfirmClient } from '@/components/features/newsletter';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container } from '@/components/ui';
import { getNewsletterDictionary, isSupportedLocale } from '@/lib/i18n';
import { buildLocalizedMetadata } from '@/lib/seo';

export interface NewsletterConfirmPageProps {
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
    pathname: '/newsletter/confirm',
    title: dictionary.confirm.seoTitle,
    description: dictionary.confirm.seoDescription,
    noIndex: true,
  });
}

export default async function NewsletterConfirmPage({
  params,
  searchParams,
}: Readonly<NewsletterConfirmPageProps>): Promise<ReactNode> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getNewsletterDictionary(locale);
  const rawToken = Array.isArray(resolvedSearch.token)
    ? resolvedSearch.token[0]
    : resolvedSearch.token;

  return (
    <PageHero imageSrc={PAGE_HERO_IMAGES.twilight} variant="backdrop" height="md">
      <Container className="max-w-xl">
        <Badge variant="alpine" dot className="mb-3">
          {dictionary.confirm.eyebrow}
        </Badge>
        <NewsletterConfirmClient
          locale={locale}
          token={rawToken ?? null}
          labels={dictionary.confirm}
        />
      </Container>
    </PageHero>
  );
}
