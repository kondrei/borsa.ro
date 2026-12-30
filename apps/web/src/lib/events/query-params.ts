import {
  EventCategorySchema,
  QueryBooleanFlagSchema,
  type EventCategory,
  type ListEventsQuery,
  type ThisWeekendEventsQuery,
} from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n';

export type EventsTabMode = 'weekend' | 'upcoming';

export interface EventsFilterState {
  readonly tab: EventsTabMode;
  readonly page: number;
  readonly category?: EventCategory | undefined;
  readonly isFeatured?: boolean | undefined;
  readonly fromDate?: string | undefined;
  readonly toDate?: string | undefined;
}

export interface RawEventsSearchParams {
  tab?: string | string[] | undefined;
  page?: string | string[] | undefined;
  category?: string | string[] | undefined;
  isFeatured?: string | string[] | undefined;
  from?: string | string[] | undefined;
  to?: string | string[] | undefined;
}

const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseDateInput(raw: string | undefined): string | undefined {
  if (!raw || !DATE_INPUT_REGEX.test(raw)) {
    return undefined;
  }
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : raw;
}

export function parseEventsFilterState(raw: RawEventsSearchParams): EventsFilterState {
  const rawTab = firstParam(raw.tab);
  const tab: EventsTabMode = rawTab === 'upcoming' ? 'upcoming' : 'weekend';

  const rawPage = firstParam(raw.page);
  const parsedPage = rawPage ? Number.parseInt(rawPage, 10) : 1;
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const parsedCategory = EventCategorySchema.safeParse(firstParam(raw.category));
  const category = parsedCategory.success ? parsedCategory.data : undefined;

  const parsedFeatured = QueryBooleanFlagSchema.safeParse(firstParam(raw.isFeatured));
  const isFeatured =
    tab === 'upcoming' && parsedFeatured.success && parsedFeatured.data === 'true'
      ? true
      : undefined;

  const fromDate = tab === 'upcoming' ? parseDateInput(firstParam(raw.from)) : undefined;
  const rawToDate = tab === 'upcoming' ? parseDateInput(firstParam(raw.to)) : undefined;
  const toDate = rawToDate && (!fromDate || rawToDate >= fromDate) ? rawToDate : undefined;

  return {
    tab,
    page,
    category,
    isFeatured,
    fromDate,
    toDate,
  };
}

export function toThisWeekendQuery(
  locale: ContentLocale,
  state: EventsFilterState,
  limit: number = 12,
): Partial<ThisWeekendEventsQuery> {
  return {
    page: state.page,
    limit,
    locale,
    ...(state.category !== undefined ? { category: state.category } : {}),
  };
}

export function toListEventsQuery(
  locale: ContentLocale,
  state: EventsFilterState,
  limit: number = 12,
): Partial<ListEventsQuery> {
  return {
    page: state.page,
    limit,
    locale,
    ...(state.category !== undefined ? { category: state.category } : {}),
    ...(state.isFeatured === true ? { isFeatured: 'true' as const } : {}),
    ...(state.fromDate ? { from: `${state.fromDate}T00:00:00.000Z` } : {}),
    ...(state.toDate ? { to: `${state.toDate}T23:59:59.999Z` } : {}),
  };
}

export function buildEventsQueryRecord(
  state: EventsFilterState,
  includePage: boolean = false,
): Record<string, string | undefined> {
  return {
    ...(state.tab === 'upcoming' ? { tab: 'upcoming' } : {}),
    ...(includePage && state.page > 1 ? { page: String(state.page) } : {}),
    ...(state.category !== undefined ? { category: state.category } : {}),
    ...(state.tab === 'upcoming' && state.isFeatured === true ? { isFeatured: 'true' } : {}),
    ...(state.tab === 'upcoming' && state.fromDate ? { from: state.fromDate } : {}),
    ...(state.tab === 'upcoming' && state.toDate ? { to: state.toDate } : {}),
  };
}

export function buildEventsHref(locale: ContentLocale, state: EventsFilterState): string {
  const params = new URLSearchParams();
  const record = buildEventsQueryRecord(state, true);
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined) {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return qs.length > 0 ? `/${locale}/evenimente?${qs}` : `/${locale}/evenimente`;
}
