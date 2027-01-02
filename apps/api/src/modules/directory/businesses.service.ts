import { BUSINESS_STATUS, DEFAULT_CONTENT_LOCALE, type ContentLocale } from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import {
  createPaginatedResult,
  type PaginatedResult,
} from '../../common/pagination/paginated-result.js';
import { MEDIA_READ_PORT, type MediaReadPort } from '../../common/ports/media-read.port.js';
import {
  type AuthenticatedUser,
  USER_READ_PORT,
  type UserReadPort,
} from '../../common/ports/user-read.port.js';
import { assertBusinessStatusTransition } from './business-state-machine.js';
import type {
  BusinessListingResponse,
  CreateBusinessListingRequest,
  DeleteDirectoryResourceResponse,
  ListBusinessesQuery,
  ManageListBusinessesQuery,
  ModerateBusinessListingRequest,
  TransitionBusinessStatusRequest,
  UpdateBusinessListingRequest,
} from './directory.dto.js';
import { DirectoryMapper } from './directory.mapper.js';
import { BusinessListingRepository } from './repositories/business-listing.repository.js';
import { PlaceRepository } from './repositories/place.repository.js';

@Injectable()
export class BusinessesService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly businessListingRepository: BusinessListingRepository,
    private readonly placeRepository: PlaceRepository,
    private readonly mapper: DirectoryMapper,
    @Inject(MEDIA_READ_PORT) private readonly mediaReadPort: MediaReadPort,
    @Inject(USER_READ_PORT) private readonly userReadPort: UserReadPort,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async listPublished(
    query: ListBusinessesQuery,
  ): Promise<PaginatedResult<BusinessListingResponse>> {
    const { items, totalItems } =
      await this.businessListingRepository.findPublishedPaginated(query);
    const mapped = items.map((listing) =>
      this.mapper.toBusinessListingResponse(listing, query.locale),
    );
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async listAll(
    query: ManageListBusinessesQuery,
  ): Promise<PaginatedResult<BusinessListingResponse>> {
    const { items, totalItems } = await this.businessListingRepository.findAllPaginated(query);
    const mapped = items.map((listing) =>
      this.mapper.toBusinessListingResponse(listing, query.locale),
    );
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async getPublishedBySlug(
    slug: string,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<BusinessListingResponse> {
    const listing = await this.businessListingRepository.findBySlugWithRelations(
      slug,
      BUSINESS_STATUS.PUBLISHED,
    );
    if (!listing) {
      throw new NotFoundException(`Published business listing with slug "${slug}" was not found.`);
    }
    return this.mapper.toBusinessListingResponse(listing, locale);
  }

  public async getById(
    id: number,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<BusinessListingResponse> {
    const listing = await this.businessListingRepository.findByIdWithRelations(id);
    if (!listing) {
      throw new NotFoundException('Business listing not found.');
    }
    return this.mapper.toBusinessListingResponse(listing, locale);
  }

  public async create(input: CreateBusinessListingRequest): Promise<BusinessListingResponse> {
    if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.coverMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced cover media asset does not exist.');
      }
    }

    if (input.ownerId !== undefined && input.ownerId !== null) {
      const ownerExists = await this.userReadPort.existsById(input.ownerId);
      if (!ownerExists) {
        throw new BadRequestException('Referenced owner user does not exist.');
      }
    }

    const createdId = await this.dataSource.transaction(async (manager) => {
      const slugInUse = await this.businessListingRepository.existsBySlug(input.slug, manager);
      if (slugInUse) {
        throw new ConflictException(`Business listing slug "${input.slug}" is already in use.`);
      }

      const placeId = input.placeId ?? null;
      if (placeId !== null) {
        const placeExists = await this.placeRepository.existsById(placeId, manager);
        if (!placeExists) {
          throw new BadRequestException('Referenced place does not exist.');
        }
      }

      const listing = await this.businessListingRepository.createAndSave(
        {
          slug: input.slug,
          businessType: input.businessType,
          ownerId: input.ownerId ?? null,
          placeId,
          coverMediaId: input.coverMediaId ?? null,
          phone: input.phone ?? null,
          email: input.email ?? null,
          websiteUrl: input.websiteUrl ?? null,
          address: input.address,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          openingHours: input.openingHours ?? null,
          priceTier: input.priceTier ?? null,
          isFeatured: input.isFeatured,
          isVerified: input.isVerified,
        },
        manager,
      );

      await this.businessListingRepository.upsertTranslations(
        listing.id,
        input.translations.map((translation) => ({
          locale: translation.locale,
          name: translation.name,
          shortDescription: translation.shortDescription ?? null,
          description: translation.description,
          seoTitle: translation.seoTitle ?? null,
          seoDescription: translation.seoDescription ?? null,
        })),
        manager,
      );

      return listing.id;
    });

    const loaded = await this.businessListingRepository.findByIdWithRelations(createdId);
    if (!loaded) {
      throw new InternalServerErrorException('Created business listing could not be reloaded.');
    }

    return this.mapper.toBusinessListingResponse(loaded, DEFAULT_CONTENT_LOCALE);
  }

  public async update(
    id: number,
    input: UpdateBusinessListingRequest,
  ): Promise<BusinessListingResponse> {
    if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.coverMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced cover media asset does not exist.');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      const listing = await this.businessListingRepository.findByIdWithRelations(id, manager);
      if (!listing) {
        throw new NotFoundException('Business listing not found.');
      }

      if (input.slug !== undefined && input.slug !== listing.slug) {
        const slugInUse = await this.businessListingRepository.existsBySlug(input.slug, manager);
        if (slugInUse) {
          throw new ConflictException(`Business listing slug "${input.slug}" is already in use.`);
        }
        listing.slug = input.slug;
      }

      if (input.placeId !== undefined) {
        if (input.placeId !== null) {
          const placeExists = await this.placeRepository.existsById(input.placeId, manager);
          if (!placeExists) {
            throw new BadRequestException('Referenced place does not exist.');
          }
        }
        listing.placeId = input.placeId;
        listing.place = null;
      }

      if (input.businessType !== undefined) {
        listing.businessType = input.businessType;
      }
      if (input.coverMediaId !== undefined) {
        listing.coverMediaId = input.coverMediaId;
      }
      if (input.phone !== undefined) {
        listing.phone = input.phone;
      }
      if (input.email !== undefined) {
        listing.email = input.email;
      }
      if (input.websiteUrl !== undefined) {
        listing.websiteUrl = input.websiteUrl;
      }
      if (input.address !== undefined) {
        listing.address = input.address;
      }
      if (input.latitude !== undefined) {
        listing.latitude = input.latitude;
      }
      if (input.longitude !== undefined) {
        listing.longitude = input.longitude;
      }
      if (input.openingHours !== undefined) {
        listing.openingHours = input.openingHours;
      }
      if (input.priceTier !== undefined) {
        listing.priceTier = input.priceTier;
      }

      await this.businessListingRepository.save(listing, manager);

      if (input.translations !== undefined) {
        await this.businessListingRepository.upsertTranslations(
          listing.id,
          input.translations.map((translation) => ({
            locale: translation.locale,
            name: translation.name,
            shortDescription: translation.shortDescription ?? null,
            description: translation.description,
            seoTitle: translation.seoTitle ?? null,
            seoDescription: translation.seoDescription ?? null,
          })),
          manager,
        );
      }
    });

    const reloaded = await this.businessListingRepository.findByIdWithRelations(id);
    if (!reloaded) {
      throw new InternalServerErrorException('Updated business listing could not be reloaded.');
    }

    return this.mapper.toBusinessListingResponse(reloaded, DEFAULT_CONTENT_LOCALE);
  }

  public async moderate(
    id: number,
    input: ModerateBusinessListingRequest,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<BusinessListingResponse> {
    if (input.ownerId !== undefined && input.ownerId !== null) {
      const ownerExists = await this.userReadPort.existsById(input.ownerId);
      if (!ownerExists) {
        throw new BadRequestException('Referenced owner user does not exist.');
      }
    }

    const listing = await this.businessListingRepository.findByIdWithRelations(id);
    if (!listing) {
      throw new NotFoundException('Business listing not found.');
    }

    const previousIsFeatured = listing.isFeatured;
    const previousIsVerified = listing.isVerified;
    const previousOwnerId = listing.ownerId;

    if (input.isFeatured !== undefined) {
      listing.isFeatured = input.isFeatured;
    }
    if (input.isVerified !== undefined) {
      listing.isVerified = input.isVerified;
    }
    if (input.ownerId !== undefined) {
      listing.ownerId = input.ownerId;
    }

    const saved = await this.businessListingRepository.save(listing);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BUSINESS_MODERATED,
      targetType: 'business_listing',
      targetId: saved.id,
      correlationId,
      metadata: {
        previousIsFeatured,
        nextIsFeatured: saved.isFeatured,
        previousIsVerified,
        nextIsVerified: saved.isVerified,
        previousOwnerId,
        nextOwnerId: saved.ownerId,
      },
      occurredAt: new Date(),
    });

    return this.mapper.toBusinessListingResponse(saved, DEFAULT_CONTENT_LOCALE);
  }

  public async transitionStatus(
    id: number,
    input: TransitionBusinessStatusRequest,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<BusinessListingResponse> {
    const listing = await this.businessListingRepository.findByIdWithRelations(id);
    if (!listing) {
      throw new NotFoundException('Business listing not found.');
    }

    const previousStatus = listing.status;
    assertBusinessStatusTransition(previousStatus, input.status);

    const now = new Date();
    listing.status = input.status;
    if (input.status === BUSINESS_STATUS.PUBLISHED) {
      listing.publishedAt = now;
    } else if (input.status === BUSINESS_STATUS.ARCHIVED) {
      listing.archivedAt = now;
    }

    const saved = await this.businessListingRepository.save(listing);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BUSINESS_STATUS_CHANGED,
      targetType: 'business_listing',
      targetId: saved.id,
      correlationId,
      metadata: {
        slug: saved.slug,
        previousStatus,
        nextStatus: saved.status,
      },
      occurredAt: now,
    });

    return this.mapper.toBusinessListingResponse(saved, DEFAULT_CONTENT_LOCALE);
  }

  public async deleteById(
    id: number,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<DeleteDirectoryResourceResponse> {
    const listing = await this.businessListingRepository.findById(id);
    if (!listing) {
      throw new NotFoundException('Business listing not found.');
    }

    await this.businessListingRepository.softDeleteById(listing.id);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BUSINESS_DELETED,
      targetType: 'business_listing',
      targetId: listing.id,
      correlationId,
      metadata: {
        slug: listing.slug,
        status: listing.status,
        ownerId: listing.ownerId,
      },
      occurredAt: new Date(),
    });

    return { deleted: true, id: listing.id };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
