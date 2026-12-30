import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/components/features/auth/auth-provider';
import { Footer, Header, LocaleGeoDetector, MobileTabBar } from '@/components/layout';
import { getSiteOrigin } from '@/lib/config';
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
    metadataBase: new URL(getSiteOrigin()),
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
    <html
      lang={locale}
      className={`${inter.variable} ${plusJakartaSans.variable} dark`}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-primary antialiased">
        <AuthProvider>
          <LocaleGeoDetector currentLocale={locale} />
          <Header locale={locale} dictionary={dictionary} />
          <main className="flex-1">{children}</main>
          <Footer locale={locale} dictionary={dictionary} />
          <MobileTabBar
            locale={locale}
            labels={{
              home: dictionary.mobileTabs.home,
              search: dictionary.mobileTabs.search,
              post: dictionary.mobileTabs.post,
              events: dictionary.mobileTabs.events,
              account: dictionary.mobileTabs.account,
              navLabel: dictionary.mobileTabs.label,
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
