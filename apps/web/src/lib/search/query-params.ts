import {
  SEARCH_ENTITY_TYPE,
  SEARCH_ENTITY_TYPES,
  type SearchEntityType,
  type SearchResultItem,
} from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n/config';

export interface ParsedSearchPageParams {
  readonly q: string;
  readonly types: readonly SearchEntityType[];
  readonly page: number;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export function parseSearchPageParams(raw: {
  q?: string | string[] | undefined;
  types?: string | string[] | undefined;
  page?: string | string[] | undefined;
}): ParsedSearchPageParams {
  const rawQ = firstParam(raw.q) ?? '';
  const q = rawQ.trim().slice(0, 120);

  const rawTypes = firstParam(raw.types) ?? '';
  const parsedTypes: SearchEntityType[] = [];
  for (const part of rawTypes.split(',')) {
    const trimmed = part.trim();
    if ((SEARCH_ENTITY_TYPES as readonly string[]).includes(trimmed)) {
      const typed = trimmed as SearchEntityType;
      if (!parsedTypes.includes(typed)) {
        parsedTypes.push(typed);
      }
    }
  }

  const rawPage = firstParam(raw.page);
  const numericPage = rawPage ? Number(rawPage) : 1;
  const page = Number.isInteger(numericPage) && numericPage >= 1 ? numericPage : 1;

  return {
    q,
    types: parsedTypes,
    page,
  };
}

export function buildSearchPageHref(
  locale: ContentLocale,
  params: {
    readonly q?: string | undefined;
    readonly types?: readonly SearchEntityType[] | undefined;
    readonly page?: number | undefined;
  },
): string {
  const searchParams = new URLSearchParams();
  const trimmedQ = params.q?.trim();
  if (trimmedQ && trimmedQ.length > 0) {
    searchParams.set('q', trimmedQ);
  }
  if (params.types && params.types.length > 0 && params.types.length < SEARCH_ENTITY_TYPES.length) {
    searchParams.set('types', params.types.join(','));
  }
  if (params.page && params.page > 1) {
    searchParams.set('page', String(params.page));
  }
  const qs = searchParams.toString();
  return qs.length > 0 ? `/${locale}/cautare?${qs}` : `/${locale}/cautare`;
}

export function resolveSearchResultHref(
  locale: ContentLocale,
  item: Pick<SearchResultItem, 'type' | 'slug'>,
): string {
  const encodedSlug = encodeURIComponent(item.slug);
  switch (item.type) {
    case SEARCH_ENTITY_TYPE.ARTICLE:
      return `/${locale}/ghid/${encodedSlug}`;
    case SEARCH_ENTITY_TYPE.BUSINESS:
      return `/${locale}/firme/${encodedSlug}`;
    case SEARCH_ENTITY_TYPE.EVENT:
      return `/${locale}/evenimente/${encodedSlug}`;
  }
}
