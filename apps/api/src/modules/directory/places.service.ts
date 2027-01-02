import { DEFAULT_CONTENT_LOCALE, type ContentLocale } from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  createPaginatedResult,
  type PaginatedResult,
} from '../../common/pagination/paginated-result.js';
import { MEDIA_READ_PORT, type MediaReadPort } from '../../common/ports/media-read.port.js';
import type {
  CreatePlaceRequest,
  DeleteDirectoryResourceResponse,
  ListPlacesQuery,
  ManageListPlacesQuery,
  PlaceResponse,
  UpdatePlaceRequest,
} from './directory.dto.js';
import { DirectoryMapper } from './directory.mapper.js';
import { PlaceRepository } from './repositories/place.repository.js';

@Injectable()
export class PlacesService {
  public constructor(
    private readonly placeRepository: PlaceRepository,
    private readonly mapper: DirectoryMapper,
    @Inject(MEDIA_READ_PORT) private readonly mediaReadPort: MediaReadPort,
  ) {}

  public async listPublished(query: ListPlacesQuery): Promise<PaginatedResult<PlaceResponse>> {
    const { items, totalItems } = await this.placeRepository.findPublishedPaginated(query);
    const mapped = items.map((place) => this.mapper.toPlaceResponse(place, query.locale));
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async listAll(query: ManageListPlacesQuery): Promise<PaginatedResult<PlaceResponse>> {
    const { items, totalItems } = await this.placeRepository.findAllPaginated(query);
    const mapped = items.map((place) => this.mapper.toPlaceResponse(place, query.locale));
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async getPublishedBySlug(
    slug: string,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<PlaceResponse> {
    const place = await this.placeRepository.findPublishedBySlug(slug);
    if (!place) {
      throw new NotFoundException(`Published place with slug "${slug}" was not found.`);
    }
    return this.mapper.toPlaceResponse(place, locale);
  }

  public async getById(
    id: number,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<PlaceResponse> {
    const place = await this.placeRepository.findById(id);
    if (!place) {
      throw new NotFoundException('Place not found.');
    }
    return this.mapper.toPlaceResponse(place, locale);
  }

  public async create(input: CreatePlaceRequest): Promise<PlaceResponse> {
    if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.coverMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced cover media asset does not exist.');
      }
    }

    const slugExists = await this.placeRepository.existsBySlug(input.slug);
    if (slugExists) {
      throw new ConflictException(`Place slug "${input.slug}" is already in use.`);
    }

    const created = await this.placeRepository.createAndSave({
      slug: input.slug,
      category: input.category,
      nameRo: input.nameRo,
      nameEn: input.nameEn ?? null,
      nameIt: input.nameIt ?? null,
      descriptionRo: input.descriptionRo ?? null,
      descriptionEn: input.descriptionEn ?? null,
      descriptionIt: input.descriptionIt ?? null,
      address: input.address ?? null,
      latitude: input.latitude,
      longitude: input.longitude,
      elevationMeters: input.elevationMeters ?? null,
      coverMediaId: input.coverMediaId ?? null,
      isPublished: input.isPublished,
    });

    return this.mapper.toPlaceResponse(created, DEFAULT_CONTENT_LOCALE);
  }

  public async update(id: number, input: UpdatePlaceRequest): Promise<PlaceResponse> {
    const place = await this.placeRepository.findById(id);
    if (!place) {
      throw new NotFoundException('Place not found.');
    }

    if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.coverMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced cover media asset does not exist.');
      }
    }

    if (input.slug !== undefined && input.slug !== place.slug) {
      const slugExists = await this.placeRepository.existsBySlug(input.slug);
      if (slugExists) {
        throw new ConflictException(`Place slug "${input.slug}" is already in use.`);
      }
      place.slug = input.slug;
    }

    if (input.category !== undefined) {
      place.category = input.category;
    }
    if (input.nameRo !== undefined) {
      place.nameRo = input.nameRo;
    }
    if (input.nameEn !== undefined) {
      place.nameEn = input.nameEn;
    }
    if (input.nameIt !== undefined) {
      place.nameIt = input.nameIt;
    }
    if (input.descriptionRo !== undefined) {
      place.descriptionRo = input.descriptionRo;
    }
    if (input.descriptionEn !== undefined) {
      place.descriptionEn = input.descriptionEn;
    }
    if (input.descriptionIt !== undefined) {
      place.descriptionIt = input.descriptionIt;
    }
    if (input.address !== undefined) {
      place.address = input.address;
    }
    if (input.latitude !== undefined) {
      place.latitude = input.latitude;
    }
    if (input.longitude !== undefined) {
      place.longitude = input.longitude;
    }
    if (input.elevationMeters !== undefined) {
      place.elevationMeters = input.elevationMeters;
    }
    if (input.coverMediaId !== undefined) {
      place.coverMediaId = input.coverMediaId;
    }
    if (input.isPublished !== undefined) {
      place.isPublished = input.isPublished;
    }

    const saved = await this.placeRepository.save(place);
    return this.mapper.toPlaceResponse(saved, DEFAULT_CONTENT_LOCALE);
  }

  public async deleteById(id: number): Promise<DeleteDirectoryResourceResponse> {
    const place = await this.placeRepository.findById(id);
    if (!place) {
      throw new NotFoundException('Place not found.');
    }

    await this.placeRepository.softDeleteById(place.id);
    return { deleted: true, id: place.id };
  }
}
