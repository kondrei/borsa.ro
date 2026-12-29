import type { Metadata } from 'next';
import { getPublicEnv } from '@/lib/config';
import { CONTENT_LOCALES, DEFAULT_CONTENT_LOCALE, type ContentLocale } from '@/lib/i18n';

export interface BuildLocalizedMetadataInput {
  locale: ContentLocale;
  /** Path relative to the locale prefix, e.g. '' for home, '/conditii', '/ghid/my-slug'. */
  pathname: string;
  title: string;
  description: string;
  ogType?: 'website' | 'article' | undefined;
  imagePath?: string | undefined;
  imageAlt?: string | undefined;
  publishedTime?: string | undefined;
  modifiedTime?: string | undefined;
  tags?: readonly string[] | undefined;
  noIndex?: boolean | undefined;
}

const OG_LOCALE_MAP: Record<ContentLocale, string> = {
  ro: 'ro_RO',
  en: 'en_US',
  it: 'it_IT',
};

function getSafeSiteOrigin(): string {
  try {
    return getPublicEnv().NEXT_PUBLIC_SITE_URL;
  } catch {
    return 'https://borsa.ro';
  }
}

export function buildAbsoluteLocalizedUrl(locale: ContentLocale, pathname: string): string {
  const origin = getSafeSiteOrigin().replace(/\/+$/, '');
  const normalizedPath =
    pathname === '' || pathname === '/' ? '' : pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${origin}/${locale}${normalizedPath}`;
}

export function buildAbsoluteAssetUrl(assetPath: string): string {
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
    return assetPath;
  }
  const origin = getSafeSiteOrigin().replace(/\/+$/, '');
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${origin}${normalized}`;
}

export function buildLocalizedMetadata(input: BuildLocalizedMetadataInput): Metadata {
  const canonicalUrl = buildAbsoluteLocalizedUrl(input.locale, input.pathname);
  const languages: Record<string, string> = {};

  for (const loc of CONTENT_LOCALES) {
    languages[loc] = buildAbsoluteLocalizedUrl(loc, input.pathname);
  }
  languages['x-default'] = buildAbsoluteLocalizedUrl(DEFAULT_CONTENT_LOCALE, input.pathname);

  const imageUrl = input.imagePath
    ? buildAbsoluteAssetUrl(input.imagePath)
    : buildAbsoluteAssetUrl('/images/heroes/slopes-snow-night-winter.jpg');

  const ogImages = [
    {
      url: imageUrl,
      alt: input.imageAlt ?? input.title,
    },
  ];

  const openGraph: Metadata['openGraph'] =
    input.ogType === 'article'
      ? {
          type: 'article',
          url: canonicalUrl,
          title: input.title,
          description: input.description,
          siteName: 'BORȘA.RO',
          locale: OG_LOCALE_MAP[input.locale],
          images: ogImages,
          ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
          ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
          ...(input.tags && input.tags.length > 0 ? { tags: [...input.tags] } : {}),
        }
      : {
          type: 'website',
          url: canonicalUrl,
          title: input.title,
          description: input.description,
          siteName: 'BORȘA.RO',
          locale: OG_LOCALE_MAP[input.locale],
          images: ogImages,
        };

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph,
    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description: input.description,
      images: [imageUrl],
    },
    ...(input.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}
