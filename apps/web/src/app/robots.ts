import type { MetadataRoute } from 'next';
import { getPublicEnv } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  let siteUrl = 'https://borsa.ro';
  try {
    siteUrl = getPublicEnv().NEXT_PUBLIC_SITE_URL;
  } catch {
    siteUrl = 'https://borsa.ro';
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/*/account', '/*/dashboard', '/*/auth/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
