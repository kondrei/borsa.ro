import {
  type ContentLocale,
  DEFAULT_CONTENT_LOCALE,
  SEARCH_ENTITY_TYPE,
  SEARCH_ENTITY_TYPES,
  type SearchEntityType,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { createPaginatedResult } from '../../common/pagination/paginated-result.js';
import { normalizeSearchQuery } from './romanian-text.util.js';
import type { SearchQuery, SearchResponse } from './search.dto.js';
import { SearchMapper } from './search.mapper.js';
import { type RawSearchHit, SearchRepository } from './search.repository.js';

function parseRequestedTypes(rawTypes: string | undefined): readonly SearchEntityType[] {
  if (!rawTypes) {
    return SEARCH_ENTITY_TYPES;
  }
  const unique = new Set<SearchEntityType>();
  for (const part of rawTypes.split(',')) {
    const trimmed = part.trim();
    if ((SEARCH_ENTITY_TYPES as readonly string[]).includes(trimmed)) {
      unique.add(trimmed as SearchEntityType);
    }
  }
  return unique.size > 0 ? [...unique] : SEARCH_ENTITY_TYPES;
}

function buildSearchLocales(requestedLocale: ContentLocale): readonly ContentLocale[] {
  if (requestedLocale === DEFAULT_CONTENT_LOCALE) {
    return [DEFAULT_CONTENT_LOCALE];
  }
  return [requestedLocale, DEFAULT_CONTENT_LOCALE];
}

function deduplicateByEntity(
  hits: readonly RawSearchHit[],
  preferredLocale: ContentLocale,
): RawSearchHit[] {
  const byKey = new Map<string, RawSearchHit>();

  for (const hit of hits) {
    const key = `${hit.type}:${hit.id}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, hit);
      continue;
    }

    const hitPreferred = hit.locale === preferredLocale;
    const existingPreferred = existing.locale === preferredLocale;
    if (hitPreferred && !existingPreferred) {
      byKey.set(key, hit);
    } else if (hitPreferred === existingPreferred && hit.rank > existing.rank) {
      byKey.set(key, hit);
    }
  }

  return [...byKey.values()];
}

function compareHits(a: RawSearchHit, b: RawSearchHit): number {
  if (b.rank !== a.rank) {
    return b.rank - a.rank;
  }
  const aTime = a.publishedAt?.getTime() ?? 0;
  const bTime = b.publishedAt?.getTime() ?? 0;
  if (bTime !== aTime) {
    return bTime - aTime;
  }
  return b.id - a.id;
}

@Injectable()
export class SearchService {
  public constructor(
    private readonly searchRepository: SearchRepository,
    private readonly searchMapper: SearchMapper,
  ) {}

  public async search(query: SearchQuery): Promise<SearchResponse> {
    const normalizedQuery = normalizeSearchQuery(query.q);
    if (normalizedQuery.length === 0) {
      const empty = createPaginatedResult([], 0, { page: query.page, limit: query.limit });
      return {
        query: query.q,
        locale: query.locale,
        items: [...empty.items],
        meta: empty.meta,
      };
    }

    const requestedTypes = parseRequestedTypes(query.types);
    const locales = buildSearchLocales(query.locale);

    const tasks: Array<Promise<readonly RawSearchHit[]>> = [];
    if (requestedTypes.includes(SEARCH_ENTITY_TYPE.ARTICLE)) {
      tasks.push(this.searchRepository.searchArticles(normalizedQuery, locales));
    }
    if (requestedTypes.includes(SEARCH_ENTITY_TYPE.BUSINESS)) {
      tasks.push(this.searchRepository.searchBusinesses(normalizedQuery, locales));
    }
    if (requestedTypes.includes(SEARCH_ENTITY_TYPE.EVENT)) {
      tasks.push(this.searchRepository.searchEvents(normalizedQuery, locales));
    }

    const hitGroups = await Promise.all(tasks);
    const merged = deduplicateByEntity(hitGroups.flat(), query.locale);
    merged.sort(compareHits);

    const offset = (query.page - 1) * query.limit;
    const pageHits = merged.slice(offset, offset + query.limit);
    const mappedItems = pageHits.map((hit) => this.searchMapper.toResultItem(hit));
    const paginated = createPaginatedResult(mappedItems, merged.length, {
      page: query.page,
      limit: query.limit,
    });

    return {
      query: query.q,
      locale: query.locale,
      items: [...paginated.items],
      meta: paginated.meta,
    };
  }
}
