import type { PaginationMeta } from '@borsa/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClassName } from '@/components/ui/button';
import type { ShellDictionary } from '@/lib/i18n';

export interface PaginationNavProps {
  meta: PaginationMeta;
  basePath: string;
  queryParams?: Record<string, string | undefined> | undefined;
  dictionary: ShellDictionary;
}

function buildPageHref(
  basePath: string,
  page: number,
  queryParams?: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value) {
        params.set(key, value);
      }
    }
  }
  if (page > 1) {
    params.set('page', String(page));
  }
  const qs = params.toString();
  return qs.length > 0 ? `${basePath}?${qs}` : basePath;
}

export function PaginationNav({
  meta,
  basePath,
  queryParams,
  dictionary,
}: Readonly<PaginationNavProps>): ReactNode {
  if (meta.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={dictionary.content.pagination.navLabel}
      className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-6"
    >
      {meta.hasPreviousPage ? (
        <Link
          href={buildPageHref(basePath, meta.page - 1, queryParams)}
          className={buttonClassName('glass', 'sm', 'rounded-xl text-primary')}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {dictionary.content.pagination.previous}
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={buttonClassName(
            'glass',
            'sm',
            'pointer-events-none rounded-xl opacity-40 text-muted',
          )}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {dictionary.content.pagination.previous}
        </span>
      )}

      <p className="text-xs sm:text-sm font-medium text-secondary tabular-nums">
        {dictionary.content.pagination.pageOf} {meta.page} / {meta.totalPages}
      </p>

      {meta.hasNextPage ? (
        <Link
          href={buildPageHref(basePath, meta.page + 1, queryParams)}
          className={buttonClassName('glass', 'sm', 'rounded-xl text-primary')}
        >
          {dictionary.content.pagination.next}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={buttonClassName(
            'glass',
            'sm',
            'pointer-events-none rounded-xl opacity-40 text-muted',
          )}
        >
          {dictionary.content.pagination.next}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
