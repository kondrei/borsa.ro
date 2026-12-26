import {
  CONTENT_LOCALE,
  DEFAULT_CONTENT_LOCALE,
  type BusinessClaimResponse,
  type BusinessListingResponse,
  type BusinessTranslationResponse,
  type ContentLocale,
  type PlaceResponse,
} from '@borsa/shared';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import type { BusinessClaimRequestEntity } from './entities/business-claim-request.entity.js';
import type { BusinessListingEntity } from './entities/business-listing.entity.js';
import type { BusinessTranslationEntity } from './entities/business-translation.entity.js';
import type { PlaceEntity } from './entities/place.entity.js';

@Injectable()
export class DirectoryMapper {
  public toPlaceResponse(
    entity: PlaceEntity,
    requestedLocale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): PlaceResponse {
    const localized = this.resolvePlaceLocale(entity, requestedLocale);

    return {
      id: entity.id,
      slug: entity.slug,
      category: entity.category,
      requestedLocale,
      resolvedLocale: localized.resolvedLocale,
      isFallbackLocale: localized.resolvedLocale !== requestedLocale,
      name: localized.name,
      description: localized.description,
      nameRo: entity.nameRo,
      nameEn: entity.nameEn,
      nameIt: entity.nameIt,
      descriptionRo: entity.descriptionRo,
      descriptionEn: entity.descriptionEn,
      descriptionIt: entity.descriptionIt,
      address: entity.address,
      latitude: entity.latitude,
      longitude: entity.longitude,
      elevationMeters: entity.elevationMeters,
      coverMediaId: entity.coverMediaId,
      isPublished: entity.isPublished,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toBusinessTranslationResponse(
    entity: BusinessTranslationEntity,
  ): BusinessTranslationResponse {
    return {
      id: entity.id,
      locale: entity.locale,
      name: entity.name,
      shortDescription: entity.shortDescription,
      description: entity.description,
      seoTitle: entity.seoTitle,
      seoDescription: entity.seoDescription,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toBusinessListingResponse(
    entity: BusinessListingEntity,
    requestedLocale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): BusinessListingResponse {
    const translations = entity.translations ?? [];
    const exactMatch = translations.find((item) => item.locale === requestedLocale);
    const defaultMatch = translations.find((item) => item.locale === DEFAULT_CONTENT_LOCALE);
    const resolved = exactMatch ?? defaultMatch ?? translations[0];

    if (!resolved) {
      throw new InternalServerErrorException(
        `Business listing "${entity.id}" has no translations available.`,
      );
    }

    const availableLocales = translations.map((item) => item.locale);

    return {
      id: entity.id,
      slug: entity.slug,
      status: entity.status,
      businessType: entity.businessType,
      ownerId: entity.ownerId,
      place: entity.place ? this.toPlaceResponse(entity.place, requestedLocale) : null,
      coverMediaId: entity.coverMediaId,
      phone: entity.phone,
      email: entity.email,
      websiteUrl: entity.websiteUrl,
      address: entity.address,
      latitude: entity.latitude,
      longitude: entity.longitude,
      openingHours: entity.openingHours,
      priceTier: entity.priceTier,
      isFeatured: entity.isFeatured,
      isVerified: entity.isVerified,
      requestedLocale,
      resolvedLocale: resolved.locale,
      isFallbackLocale: resolved.locale !== requestedLocale,
      availableLocales,
      translation: this.toBusinessTranslationResponse(resolved),
      publishedAt: entity.publishedAt ? entity.publishedAt.toISOString() : null,
      archivedAt: entity.archivedAt ? entity.archivedAt.toISOString() : null,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toBusinessClaimResponse(entity: BusinessClaimRequestEntity): BusinessClaimResponse {
    return {
      id: entity.id,
      businessListingId: entity.businessListingId,
      claimantUserId: entity.claimantUserId,
      status: entity.status,
      evidenceNote: entity.evidenceNote,
      evidenceMediaId: entity.evidenceMediaId,
      reviewedByUserId: entity.reviewedByUserId,
      reviewedAt: entity.reviewedAt ? entity.reviewedAt.toISOString() : null,
      reviewNote: entity.reviewNote,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  private resolvePlaceLocale(
    entity: PlaceEntity,
    requestedLocale: ContentLocale,
  ): {
    readonly resolvedLocale: ContentLocale;
    readonly name: string;
    readonly description: string | null;
  } {
    if (requestedLocale === CONTENT_LOCALE.EN && entity.nameEn !== null) {
      return {
        resolvedLocale: CONTENT_LOCALE.EN,
        name: entity.nameEn,
        description: entity.descriptionEn ?? entity.descriptionRo,
      };
    }

    if (requestedLocale === CONTENT_LOCALE.IT && entity.nameIt !== null) {
      return {
        resolvedLocale: CONTENT_LOCALE.IT,
        name: entity.nameIt,
        description: entity.descriptionIt ?? entity.descriptionRo,
      };
    }

    return {
      resolvedLocale: DEFAULT_CONTENT_LOCALE,
      name: entity.nameRo,
      description: entity.descriptionRo,
    };
  }
}
