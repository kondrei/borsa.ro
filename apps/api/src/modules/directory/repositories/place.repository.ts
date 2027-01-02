import type { ListPlacesQuery, ManageListPlacesQuery, PlaceCategory } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { PlaceEntity } from '../entities/place.entity.js';

export interface CreatePlaceRecordInput {
  readonly slug: string;
  readonly category: PlaceCategory;
  readonly nameRo: string;
  readonly nameEn: string | null;
  readonly nameIt: string | null;
  readonly descriptionRo: string | null;
  readonly descriptionEn: string | null;
  readonly descriptionIt: string | null;
  readonly address: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly elevationMeters: number | null;
  readonly coverMediaId: number | null;
  readonly isPublished: boolean;
}

@Injectable()
export class PlaceRepository {
  public constructor(
    @InjectRepository(PlaceEntity)
    private readonly repository: Repository<PlaceEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<PlaceEntity> {
    return manager ? manager.getRepository(PlaceEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<PlaceEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findPublishedBySlug(slug: string, manager?: EntityManager): Promise<PlaceEntity | null> {
    return this.repo(manager).findOneBy({ slug, isPublished: true });
  }

  public existsById(id: number, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ id });
  }

  public existsBySlug(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ slug });
  }

  public async findPublishedPaginated(
    query: ListPlacesQuery,
  ): Promise<{ readonly items: readonly PlaceEntity[]; readonly totalItems: number }> {
    const qb = this.repository
      .createQueryBuilder('place')
      .where('place.isPublished = :isPublished', { isPublished: true });

    if (query.category !== undefined) {
      qb.andWhere('place.category = :category', { category: query.category });
    }

    if (
      query.minLat !== undefined &&
      query.maxLat !== undefined &&
      query.minLng !== undefined &&
      query.maxLng !== undefined
    ) {
      qb.andWhere('place.latitude >= :minLat AND place.latitude <= :maxLat', {
        minLat: query.minLat,
        maxLat: query.maxLat,
      });
      qb.andWhere('place.longitude >= :minLng AND place.longitude <= :maxLng', {
        minLng: query.minLng,
        maxLng: query.maxLng,
      });
    }

    const offset = (query.page - 1) * query.limit;
    const [items, totalItems] = await qb
      .orderBy('place.nameRo', 'ASC')
      .addOrderBy('place.id', 'ASC')
      .skip(offset)
      .take(query.limit)
      .getManyAndCount();

    return { items, totalItems };
  }

  public async findAllPaginated(
    query: ManageListPlacesQuery,
  ): Promise<{ readonly items: readonly PlaceEntity[]; readonly totalItems: number }> {
    const qb = this.repository.createQueryBuilder('place');

    if (query.category !== undefined) {
      qb.andWhere('place.category = :category', { category: query.category });
    }

    if (query.isPublished !== undefined) {
      qb.andWhere('place.isPublished = :isPublished', {
        isPublished: query.isPublished === 'true',
      });
    }

    if (query.search !== undefined) {
      const pattern = `%${query.search.replace(/[\\%_]/g, '\\$&')}%`;
      qb.andWhere(
        '(place.slug ILIKE :search OR place.nameRo ILIKE :search OR place.nameEn ILIKE :search OR place.nameIt ILIKE :search OR place.address ILIKE :search)',
        { search: pattern },
      );
    }

    const offset = (query.page - 1) * query.limit;
    const [items, totalItems] = await qb
      .orderBy('place.updatedAt', 'DESC')
      .addOrderBy('place.id', 'DESC')
      .skip(offset)
      .take(query.limit)
      .getManyAndCount();

    return { items, totalItems };
  }

  public createAndSave(
    input: CreatePlaceRecordInput,
    manager?: EntityManager,
  ): Promise<PlaceEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      slug: input.slug,
      category: input.category,
      nameRo: input.nameRo,
      nameEn: input.nameEn,
      nameIt: input.nameIt,
      descriptionRo: input.descriptionRo,
      descriptionEn: input.descriptionEn,
      descriptionIt: input.descriptionIt,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      elevationMeters: input.elevationMeters,
      coverMediaId: input.coverMediaId,
      isPublished: input.isPublished,
    });
    return repository.save(entity);
  }

  public save(entity: PlaceEntity, manager?: EntityManager): Promise<PlaceEntity> {
    return this.repo(manager).save(entity);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
