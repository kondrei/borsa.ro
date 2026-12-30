import type { MetadataRoute } from 'next';
import { getSiteOrigin } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteOrigin();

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
