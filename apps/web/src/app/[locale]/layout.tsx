import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Footer, Header, LocaleGeoDetector, MobileTabBar } from '@/components/layout';
import { CONTENT_LOCALES, getDictionary, isSupportedLocale } from '@/lib/i18n';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

export interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams(): Array<{ locale: string }> {
  return CONTENT_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dictionary = getDictionary(locale);

  return {
    title: {
      default: `${dictionary.brand.name} — ${dictionary.brand.region}`,
      template: `%s | ${dictionary.brand.name}`,
    },
    description: dictionary.brand.tagline,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<LocaleLayoutProps>): Promise<ReactNode> {
  const { locale } = await params;

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);

  return (
    <html lang={locale} className={`${inter.variable} ${plusJakartaSans.variable} dark`}>
      <body className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-primary antialiased">
        <LocaleGeoDetector currentLocale={locale} />
        <Header locale={locale} dictionary={dictionary} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dictionary={dictionary} />
        <MobileTabBar locale={locale} dictionary={dictionary} />
      </body>
    </html>
  );
}
