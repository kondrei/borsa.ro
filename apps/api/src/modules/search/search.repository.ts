import {
  ARTICLE_STATUS,
  BUSINESS_STATUS,
  type ContentLocale,
  EVENT_STATUS,
  SEARCH_ENTITY_TYPE,
  type SearchEntityType,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { ArticleTranslationEntity } from '../content/entities/article-translation.entity.js';
import { BusinessTranslationEntity } from '../directory/entities/business-translation.entity.js';
import { EventTranslationEntity } from '../events/entities/event-translation.entity.js';

export interface RawSearchHit {
  readonly type: SearchEntityType;
  readonly id: number;
  readonly slug: string;
  readonly title: string;
  readonly snippet: string | null;
  readonly locale: ContentLocale;
  readonly rank: number;
  readonly publishedAt: Date | null;
  readonly startsAt: Date | null;
  readonly category: string | null;
}

interface QueryRawRow {
  readonly id: string | number;
  readonly slug: string;
  readonly title: string;
  readonly snippet: string | null;
  readonly locale: ContentLocale;
  readonly rank: string | number;
  readonly published_at: Date | string | null;
  readonly starts_at?: Date | string | null;
  readonly category: string | null;
}

const MAX_HITS_PER_SOURCE = 200;

function toDateOrNull(value: Date | string | null | undefined): Date | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toRawSearchHit(type: SearchEntityType, row: QueryRawRow): RawSearchHit {
  return {
    type,
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    snippet: row.snippet ?? null,
    locale: row.locale,
    rank: Number(row.rank),
    publishedAt: toDateOrNull(row.published_at),
    startsAt: toDateOrNull(row.starts_at),
    category: row.category ?? null,
  };
}

@Injectable()
export class SearchRepository {
  public constructor(
    @InjectRepository(ArticleTranslationEntity)
    private readonly articleTranslationRepo: Repository<ArticleTranslationEntity>,
    @InjectRepository(BusinessTranslationEntity)
    private readonly businessTranslationRepo: Repository<BusinessTranslationEntity>,
    @InjectRepository(EventTranslationEntity)
    private readonly eventTranslationRepo: Repository<EventTranslationEntity>,
  ) {}

  public async searchArticles(
    normalizedQuery: string,
    locales: readonly ContentLocale[],
  ): Promise<readonly RawSearchHit[]> {
    const rows = await this.articleTranslationRepo
      .createQueryBuilder('t')
      .innerJoin('t.article', 'a')
      .leftJoin('a.category', 'c')
      .select('a.id', 'id')
      .addSelect('a.slug', 'slug')
      .addSelect('t.title', 'title')
      .addSelect('t.excerpt', 'snippet')
      .addSelect('t.locale', 'locale')
      .addSelect("ts_rank_cd(t.search_vector, websearch_to_tsquery('romanian', :q))", 'rank')
      .addSelect('a.published_at', 'published_at')
      .addSelect('c.slug', 'category')
      .where('a.status = :status', { status: ARTICLE_STATUS.PUBLISHED })
      .andWhere('a.deleted_at IS NULL')
      .andWhere('t.deleted_at IS NULL')
      .andWhere('t.locale IN (:...locales)', { locales: [...locales] })
      .andWhere("t.search_vector @@ websearch_to_tsquery('romanian', :q)", { q: normalizedQuery })
      .orderBy('rank', 'DESC')
      .addOrderBy('a.published_at', 'DESC')
      .limit(MAX_HITS_PER_SOURCE)
      .getRawMany<QueryRawRow>();

    return rows.map((row) => toRawSearchHit(SEARCH_ENTITY_TYPE.ARTICLE, row));
  }

  public async searchBusinesses(
    normalizedQuery: string,
    locales: readonly ContentLocale[],
  ): Promise<readonly RawSearchHit[]> {
    const rows = await this.businessTranslationRepo
      .createQueryBuilder('t')
      .innerJoin('t.businessListing', 'b')
      .select('b.id', 'id')
      .addSelect('b.slug', 'slug')
      .addSelect('t.name', 'title')
      .addSelect('t.short_description', 'snippet')
      .addSelect('t.locale', 'locale')
      .addSelect("ts_rank_cd(t.search_vector, websearch_to_tsquery('romanian', :q))", 'rank')
      .addSelect('b.published_at', 'published_at')
      .addSelect('b.business_type', 'category')
      .where('b.status = :status', { status: BUSINESS_STATUS.PUBLISHED })
      .andWhere('b.deleted_at IS NULL')
      .andWhere('t.deleted_at IS NULL')
      .andWhere('t.locale IN (:...locales)', { locales: [...locales] })
      .andWhere("t.search_vector @@ websearch_to_tsquery('romanian', :q)", { q: normalizedQuery })
      .orderBy('rank', 'DESC')
      .addOrderBy('b.is_featured', 'DESC')
      .addOrderBy('b.published_at', 'DESC')
      .limit(MAX_HITS_PER_SOURCE)
      .getRawMany<QueryRawRow>();

    return rows.map((row) => toRawSearchHit(SEARCH_ENTITY_TYPE.BUSINESS, row));
  }

  public async searchEvents(
    normalizedQuery: string,
    locales: readonly ContentLocale[],
  ): Promise<readonly RawSearchHit[]> {
    const rows = await this.eventTranslationRepo
      .createQueryBuilder('t')
      .innerJoin('t.event', 'e')
      .select('e.id', 'id')
      .addSelect('e.slug', 'slug')
      .addSelect('t.title', 'title')
      .addSelect('t.summary', 'snippet')
      .addSelect('t.locale', 'locale')
      .addSelect("ts_rank_cd(t.search_vector, websearch_to_tsquery('romanian', :q))", 'rank')
      .addSelect('e.published_at', 'published_at')
      .addSelect('e.starts_at', 'starts_at')
      .addSelect('e.category', 'category')
      .where('e.status = :status', { status: EVENT_STATUS.PUBLISHED })
      .andWhere('e.deleted_at IS NULL')
      .andWhere('t.deleted_at IS NULL')
      .andWhere('t.locale IN (:...locales)', { locales: [...locales] })
      .andWhere("t.search_vector @@ websearch_to_tsquery('romanian', :q)", { q: normalizedQuery })
      .orderBy('rank', 'DESC')
      .addOrderBy('e.starts_at', 'DESC')
      .limit(MAX_HITS_PER_SOURCE)
      .getRawMany<QueryRawRow>();

    return rows.map((row) => toRawSearchHit(SEARCH_ENTITY_TYPE.EVENT, row));
  }
}
