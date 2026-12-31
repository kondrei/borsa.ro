import { CommunityPostKindSchema, type CommunityPostKind } from '@borsa/shared';

export interface CommunityBoardFilters {
  readonly kind?: CommunityPostKind | undefined;
  readonly page: number;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export function parseCommunitySearchParams(raw: {
  kind?: string | string[] | undefined;
  page?: string | string[] | undefined;
}): CommunityBoardFilters {
  const rawKind = firstParam(raw.kind);
  const parsedKind = rawKind ? CommunityPostKindSchema.safeParse(rawKind) : null;

  const rawPage = firstParam(raw.page);
  const numericPage = rawPage ? Number(rawPage) : 1;
  const page = Number.isInteger(numericPage) && numericPage >= 1 ? numericPage : 1;

  return {
    ...(parsedKind?.success ? { kind: parsedKind.data } : {}),
    page,
  };
}

export function buildCommunityBoardHref(
  locale: string,
  filters: {
    readonly kind?: CommunityPostKind | undefined;
    readonly page?: number | undefined;
  },
): string {
  const params = new URLSearchParams();
  if (filters.kind) {
    params.set('kind', filters.kind);
  }
  if (filters.page && filters.page > 1) {
    params.set('page', String(filters.page));
  }
  const qs = params.toString();
  return qs.length > 0 ? `/${locale}/comunitate?${qs}` : `/${locale}/comunitate`;
}
