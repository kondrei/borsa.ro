import {
  EVENT_STATUS,
  type ContentLocale,
  type EventCategory,
  type EventStatus,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type EntityManager, In, type Repository } from 'typeorm';
import { EventTranslationEntity } from '../entities/event-translation.entity.js';
import { EventEntity } from '../entities/event.entity.js';

export interface CreateEventRecordInput {
  readonly slug: string;
  readonly category: EventCategory;
  readonly organizerId: number;
  readonly placeId: number | null;
  readonly coverMediaId: number | null;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly isAllDay: boolean;
  readonly isFeatured: boolean;
  readonly venueName: string | null;
  readonly venueAddress: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly ticketUrl: string | null;
}

export interface UpsertEventTranslationInput {
  readonly locale: ContentLocale;
  readonly title: string;
  readonly summary: string | null;
  readonly description: string;
  readonly venueNote: string | null;
}

export interface FindEventsPaginatedInput {
  readonly page: number;
  readonly limit: number;
  readonly status?: EventStatus | undefined;
  readonly category?: EventCategory | undefined;
  readonly placeId?: number | undefined;
  readonly isFeatured?: boolean | undefined;
  readonly from?: Date | undefined;
  readonly to?: Date | undefined;
  readonly search?: string | undefined;
}

@Injectable()
export class EventRepository {
  public constructor(
    @InjectRepository(EventEntity)
    private readonly repository: Repository<EventEntity>,
    @InjectRepository(EventTranslationEntity)
    private readonly translationRepository: Repository<EventTranslationEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<EventEntity> {
    return manager ? manager.getRepository(EventEntity) : this.repository;
  }

  private translationRepo(manager?: EntityManager): Repository<EventTranslationEntity> {
    return manager ? manager.getRepository(EventTranslationEntity) : this.translationRepository;
  }

  public findById(id: number, manager?: EntityManager): Promise<EventEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByIdWithTranslations(
    id: number,
    manager?: EntityManager,
  ): Promise<EventEntity | null> {
    return this.repo(manager).findOne({
      where: { id },
      relations: { translations: true },
    });
  }

  public findBySlugWithTranslations(
    slug: string,
    status?: EventStatus,
    manager?: EntityManager,
  ): Promise<EventEntity | null> {
    return this.repo(manager).findOne({
      where: status ? { slug, status } : { slug },
      relations: { translations: true },
    });
  }

  public existsBySlug(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ slug });
  }

  public async findPaginated(
    input: FindEventsPaginatedInput,
  ): Promise<{ readonly items: EventEntity[]; readonly total: number }> {
    const qb = this.repository
      .createQueryBuilder('event')
      .select('event.id', 'id')
      .addSelect('event.startsAt', 'startsAt');

    if (input.status !== undefined) {
      qb.andWhere('event.status = :status', { status: input.status });
    }

    if (input.category !== undefined) {
      qb.andWhere('event.category = :category', { category: input.category });
    }

    if (input.placeId !== undefined) {
      qb.andWhere('event.placeId = :placeId', { placeId: input.placeId });
    }

    if (input.isFeatured !== undefined) {
      qb.andWhere('event.isFeatured = :isFeatured', { isFeatured: input.isFeatured });
    }

    if (input.from !== undefined) {
      qb.andWhere('event.endsAt >= :from', { from: input.from });
    }

    if (input.to !== undefined) {
      qb.andWhere('event.startsAt <= :to', { to: input.to });
    }

    if (input.search !== undefined) {
      const pattern = `%${input.search.replace(/[\\%_]/g, '\\$&')}%`;
      qb.leftJoin('event.translations', 'translation');
      qb.andWhere(
        '(event.slug ILIKE :search OR event.venueName ILIKE :search OR translation.title ILIKE :search)',
        { search: pattern },
      );
    }

    const countQb = qb.clone().select('COUNT(DISTINCT event.id)', 'total');
    const rawCount = await countQb.getRawOne<{ total: string }>();
    const total = Number(rawCount?.total ?? 0);
    if (total === 0) {
      return { items: [], total: 0 };
    }

    const idRows = await qb
      .distinct(true)
      .orderBy('event.startsAt', 'ASC')
      .addOrderBy('event.id', 'ASC')
      .offset((input.page - 1) * input.limit)
      .limit(input.limit)
      .getRawMany<{ id: number }>();

    const ids = idRows.map((row) => Number(row.id));
    if (ids.length === 0) {
      return { items: [], total };
    }

    const loaded = await this.repository.find({
      where: { id: In(ids) },
      relations: { translations: true },
    });

    const byId = new Map<number, EventEntity>();
    for (const item of loaded) {
      byId.set(item.id, item);
    }

    const ordered: EventEntity[] = [];
    for (const id of ids) {
      const entity = byId.get(id);
      if (entity) {
        ordered.push(entity);
      }
    }

    return { items: ordered, total };
  }

  public async createEvent(
    input: CreateEventRecordInput,
    manager?: EntityManager,
  ): Promise<EventEntity> {
    const entity = this.repo(manager).create({
      slug: input.slug,
      category: input.category,
      status: EVENT_STATUS.DRAFT,
      organizerId: input.organizerId,
      placeId: input.placeId,
      coverMediaId: input.coverMediaId,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      isAllDay: input.isAllDay,
      isFeatured: input.isFeatured,
      venueName: input.venueName,
      venueAddress: input.venueAddress,
      latitude: input.latitude,
      longitude: input.longitude,
      ticketUrl: input.ticketUrl,
      publishedAt: null,
      cancelledAt: null,
      archivedAt: null,
    });

    return this.repo(manager).save(entity);
  }

  public saveEvent(entity: EventEntity, manager?: EntityManager): Promise<EventEntity> {
    return this.repo(manager).save(entity);
  }

  public async upsertTranslations(
    eventId: number,
    translations: readonly UpsertEventTranslationInput[],
    manager?: EntityManager,
  ): Promise<void> {
    const repo = this.translationRepo(manager);
    const existing = await repo.find({
      where: { eventId },
    });

    const existingByLocale = new Map<ContentLocale, EventTranslationEntity>();
    for (const row of existing) {
      existingByLocale.set(row.locale, row);
    }

    for (const item of translations) {
      const current = existingByLocale.get(item.locale);
      if (current) {
        current.title = item.title;
        current.summary = item.summary;
        current.description = item.description;
        current.venueNote = item.venueNote;
        await repo.save(current);
      } else {
        const created = repo.create({
          eventId,
          locale: item.locale,
          title: item.title,
          summary: item.summary,
          description: item.description,
          venueNote: item.venueNote,
        });
        await repo.save(created);
      }
    }
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
