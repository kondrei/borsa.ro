import { CONTENT_LOCALES } from '@borsa/shared';
import { revalidatePath } from 'next/cache';

export type PublicRevalidationTarget =
  'businesses' | 'places' | 'articles' | 'taxonomies' | 'events';

export function revalidatePublicRoutes(target: PublicRevalidationTarget): void {
  try {
    for (const locale of CONTENT_LOCALES) {
      if (target === 'businesses' || target === 'places') {
        revalidatePath(`/${locale}/firme`, 'layout');
      } else if (target === 'articles' || target === 'taxonomies') {
        revalidatePath(`/${locale}/ghid`, 'layout');
      } else if (target === 'events') {
        revalidatePath(`/${locale}/evenimente`, 'layout');
      }
      revalidatePath(`/${locale}`, 'page');
    }
    revalidatePath('/sitemap.xml');
  } catch {
    // Revalidation is best-effort outside active Next.js request contexts (e.g. unit tests).
  }
}
