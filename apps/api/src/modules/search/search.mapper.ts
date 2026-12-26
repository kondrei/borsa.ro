import { Injectable } from '@nestjs/common';
import type { SearchResultItem } from './search.dto.js';
import type { RawSearchHit } from './search.repository.js';

@Injectable()
export class SearchMapper {
  public toResultItem(hit: RawSearchHit): SearchResultItem {
    return {
      type: hit.type,
      id: hit.id,
      slug: hit.slug,
      title: hit.title,
      snippet: hit.snippet,
      locale: hit.locale,
      rank: Number(hit.rank.toFixed(6)),
      publishedAt: hit.publishedAt ? hit.publishedAt.toISOString() : null,
      startsAt: hit.startsAt ? hit.startsAt.toISOString() : null,
      category: hit.category,
    };
  }
}
