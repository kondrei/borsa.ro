import {
  DEFAULT_CONTENT_LOCALE,
  EVENT_STATUS,
  type ContentLocale,
  type CreateEventRequest,
  type DeleteEventResponse,
  type EventResponse,
  type ListEventsQuery,
  type ManageListEventsQuery,
  type PaginatedResult,
  type ThisWeekendEventsQuery,
  type TransitionEventStatusRequest,
  type UpdateEventRequest,
} from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import { createPaginatedResult } from '../../common/pagination/paginated-result.js';
import { MEDIA_READ_PORT, type MediaReadPort } from '../../common/ports/media-read.port.js';
import { PLACE_READ_PORT, type PlaceReadPort } from '../../common/ports/place-read.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { getBucharestThisWeekendWindow } from './bucharest-weekend.util.js';
import { assertValidEventTransition } from './event-state-machine.js';
import { EventsMapper } from './events.mapper.js';
import { EventRepository } from './repositories/event.repository.js';

@Injectable()
export class EventsService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly eventRepository: EventRepository,
    private readonly eventsMapper: EventsMapper,
    @Inject(PLACE_READ_PORT) private readonly placeReadPort: PlaceReadPort,
    @Inject(MEDIA_READ_PORT) private readonly mediaReadPort: MediaReadPort,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async listPublished(query: ListEventsQuery): Promise<PaginatedResult<EventResponse>> {
    const result = await this.eventRepository.findPaginated({
      page: query.page,
      limit: query.limit,
      status: EVENT_STATUS.PUBLISHED,
      category: query.category,
      placeId: query.placeId,
      isFeatured: query.isFeatured === undefined ? undefined : query.isFeatured === 'true',
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
    });

    return createPaginatedResult(
      result.items.map((item) => this.eventsMapper.toResponse(item, query.locale)),
      result.total,
      query,
    );
  }

  public async listAll(query: ManageListEventsQuery): Promise<PaginatedResult<EventResponse>> {
    const result = await this.eventRepository.findPaginated({
      page: query.page,
      limit: query.limit,
      status: query.status,
      category: query.category,
      placeId: query.placeId,
      isFeatured: query.isFeatured === undefined ? undefined : query.isFeatured === 'true',
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      search: query.search,
    });

    return createPaginatedResult(
      result.items.map((item) => this.eventsMapper.toResponse(item, query.locale)),
      result.total,
      query,
    );
  }

  public async listThisWeekend(
    query: ThisWeekendEventsQuery,
  ): Promise<PaginatedResult<EventResponse>> {
    const referenceDate = query.referenceAt ? new Date(query.referenceAt) : new Date();
    const window = getBucharestThisWeekendWindow(referenceDate);

    const result = await this.eventRepository.findPaginated({
      page: query.page,
      limit: query.limit,
      status: EVENT_STATUS.PUBLISHED,
      category: query.category,
      from: window.start,
      to: window.end,
    });

    return createPaginatedResult(
      result.items.map((item) => this.eventsMapper.toResponse(item, query.locale)),
      result.total,
      query,
    );
  }

  public async getPublishedBySlug(
    slug: string,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<EventResponse> {
    const event = await this.eventRepository.findBySlugWithTranslations(
      slug,
      EVENT_STATUS.PUBLISHED,
    );
    if (!event) {
      throw new NotFoundException('Event not found.');
    }

    return this.eventsMapper.toResponse(event, locale);
  }

  public async getById(
    id: number,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<EventResponse> {
    const event = await this.eventRepository.findByIdWithTranslations(id);
    if (!event) {
      throw new NotFoundException('Event not found.');
    }

    return this.eventsMapper.toResponse(event, locale);
  }

  public async create(user: AuthenticatedUser, input: CreateEventRequest): Promise<EventResponse> {
    await this.assertReferencesExist(input.placeId ?? null, input.coverMediaId ?? null);

    const createdId = await this.dataSource.transaction(async (manager) => {
      const slugTaken = await this.eventRepository.existsBySlug(input.slug, manager);
      if (slugTaken) {
        throw new ConflictException(`Event slug "${input.slug}" is already in use.`);
      }

      const event = await this.eventRepository.createEvent(
        {
          slug: input.slug,
          category: input.category,
          organizerId: user.id,
          placeId: input.placeId ?? null,
          coverMediaId: input.coverMediaId ?? null,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
          isAllDay: input.isAllDay,
          isFeatured: input.isFeatured,
          venueName: input.venueName ?? null,
          venueAddress: input.venueAddress ?? null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          ticketUrl: input.ticketUrl ?? null,
        },
        manager,
      );

      await this.eventRepository.upsertTranslations(
        event.id,
        input.translations.map((translation) => ({
          locale: translation.locale,
          title: translation.title,
          summary: translation.summary ?? null,
          description: translation.description,
          venueNote: translation.venueNote ?? null,
        })),
        manager,
      );

      return event.id;
    });

    return this.getById(createdId, DEFAULT_CONTENT_LOCALE);
  }

  public async update(id: number, input: UpdateEventRequest): Promise<EventResponse> {
    await this.assertReferencesExist(
      input.placeId !== undefined ? input.placeId : null,
      input.coverMediaId !== undefined ? input.coverMediaId : null,
    );

    await this.dataSource.transaction(async (manager) => {
      const event = await this.eventRepository.findById(id, manager);
      if (!event) {
        throw new NotFoundException('Event not found.');
      }

      if (input.slug !== undefined && input.slug !== event.slug) {
        const slugTaken = await this.eventRepository.existsBySlug(input.slug, manager);
        if (slugTaken) {
          throw new ConflictException(`Event slug "${input.slug}" is already in use.`);
        }
        event.slug = input.slug;
      }

      const nextStartsAt = input.startsAt !== undefined ? new Date(input.startsAt) : event.startsAt;
      const nextEndsAt = input.endsAt !== undefined ? new Date(input.endsAt) : event.endsAt;
      if (nextEndsAt.getTime() < nextStartsAt.getTime()) {
        throw new BadRequestException('endsAt must be greater than or equal to startsAt.');
      }

      event.startsAt = nextStartsAt;
      event.endsAt = nextEndsAt;

      if (input.category !== undefined) {
        event.category = input.category;
      }
      if (input.isAllDay !== undefined) {
        event.isAllDay = input.isAllDay;
      }
      if (input.isFeatured !== undefined) {
        event.isFeatured = input.isFeatured;
      }
      if (input.placeId !== undefined) {
        event.placeId = input.placeId;
      }
      if (input.coverMediaId !== undefined) {
        event.coverMediaId = input.coverMediaId;
      }
      if (input.venueName !== undefined) {
        event.venueName = input.venueName;
      }
      if (input.venueAddress !== undefined) {
        event.venueAddress = input.venueAddress;
      }
      if (input.latitude !== undefined) {
        event.latitude = input.latitude;
      }
      if (input.longitude !== undefined) {
        event.longitude = input.longitude;
      }
      if (input.ticketUrl !== undefined) {
        event.ticketUrl = input.ticketUrl;
      }

      await this.eventRepository.saveEvent(event, manager);

      if (input.translations !== undefined) {
        await this.eventRepository.upsertTranslations(
          event.id,
          input.translations.map((translation) => ({
            locale: translation.locale,
            title: translation.title,
            summary: translation.summary ?? null,
            description: translation.description,
            venueNote: translation.venueNote ?? null,
          })),
          manager,
        );
      }
    });

    return this.getById(id, DEFAULT_CONTENT_LOCALE);
  }

  public async transitionStatus(
    id: number,
    input: TransitionEventStatusRequest,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<EventResponse> {
    const now = new Date();
    const { slug, previousStatus } = await this.dataSource.transaction(async (manager) => {
      const event = await this.eventRepository.findById(id, manager);
      if (!event) {
        throw new NotFoundException('Event not found.');
      }

      const priorStatus = event.status;
      assertValidEventTransition(priorStatus, input.status);

      event.status = input.status;
      if (input.status === EVENT_STATUS.PUBLISHED) {
        event.publishedAt = now;
      } else if (input.status === EVENT_STATUS.CANCELLED) {
        event.cancelledAt = now;
      } else if (input.status === EVENT_STATUS.ARCHIVED) {
        event.archivedAt = now;
      }

      await this.eventRepository.saveEvent(event, manager);
      return { slug: event.slug, previousStatus: priorStatus };
    });

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.EVENT_STATUS_CHANGED,
      targetType: 'event',
      targetId: id,
      correlationId,
      metadata: {
        slug,
        previousStatus,
        nextStatus: input.status,
      },
      occurredAt: now,
    });

    return this.getById(id, DEFAULT_CONTENT_LOCALE);
  }

  public async deleteById(
    id: number,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<DeleteEventResponse> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found.');
    }

    await this.eventRepository.softDeleteById(id);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.EVENT_DELETED,
      targetType: 'event',
      targetId: id,
      correlationId,
      metadata: {
        slug: existing.slug,
        status: existing.status,
        organizerId: existing.organizerId,
      },
      occurredAt: new Date(),
    });

    return { deleted: true, id };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }

  private async assertReferencesExist(
    placeId: number | null,
    coverMediaId: number | null,
  ): Promise<void> {
    if (placeId !== null) {
      const exists = await this.placeReadPort.existsById(placeId);
      if (!exists) {
        throw new BadRequestException(`Referenced place ${placeId} does not exist.`);
      }
    }

    if (coverMediaId !== null) {
      const exists = await this.mediaReadPort.existsById(coverMediaId);
      if (!exists) {
        throw new BadRequestException(`Referenced media asset ${coverMediaId} does not exist.`);
      }
    }
  }
}
