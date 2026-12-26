import {
  CONTENT_LOCALE,
  DEFAULT_CONTENT_LOCALE,
  type ContentLocale,
  type EventResponse,
} from '@borsa/shared';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import type { EventTranslationEntity } from './entities/event-translation.entity.js';
import type { EventEntity } from './entities/event.entity.js';

@Injectable()
export class EventsMapper {
  public toResponse(
    entity: EventEntity,
    requestedLocale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): EventResponse {
    const translations = (entity.translations ?? []).filter((item) => item.deletedAt === null);
    const resolved = this.resolveTranslation(translations, requestedLocale);
    const availableLocales = translations.map((item) => item.locale);

    return {
      id: entity.id,
      slug: entity.slug,
      category: entity.category,
      status: entity.status,
      organizerId: entity.organizerId,
      placeId: entity.placeId,
      coverMediaId: entity.coverMediaId,
      startsAt: entity.startsAt.toISOString(),
      endsAt: entity.endsAt.toISOString(),
      isAllDay: entity.isAllDay,
      isFeatured: entity.isFeatured,
      venueName: entity.venueName,
      venueAddress: entity.venueAddress,
      latitude: entity.latitude,
      longitude: entity.longitude,
      ticketUrl: entity.ticketUrl,
      publishedAt: entity.publishedAt ? entity.publishedAt.toISOString() : null,
      cancelledAt: entity.cancelledAt ? entity.cancelledAt.toISOString() : null,
      archivedAt: entity.archivedAt ? entity.archivedAt.toISOString() : null,
      requestedLocale,
      resolvedLocale: resolved.locale,
      translation: {
        locale: resolved.locale,
        title: resolved.title,
        summary: resolved.summary,
        description: resolved.description,
        venueNote: resolved.venueNote,
      },
      availableLocales,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  private resolveTranslation(
    translations: readonly EventTranslationEntity[],
    requestedLocale: ContentLocale,
  ): EventTranslationEntity {
    const exact = translations.find((item) => item.locale === requestedLocale);
    if (exact) {
      return exact;
    }

    const fallbackRo = translations.find((item) => item.locale === CONTENT_LOCALE.RO);
    if (fallbackRo) {
      return fallbackRo;
    }

    const first = translations[0];
    if (!first) {
      throw new InternalServerErrorException('Event has no available translations.');
    }

    return first;
  }
}
