import {
  BUSINESS_STATUS,
  type BusinessStatus,
  type BusinessType,
  type ListBusinessesQuery,
  type ManageListBusinessesQuery,
  type OpeningHours,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type EntityManager, type Repository } from 'typeorm';
import { BusinessListingEntity } from '../entities/business-listing.entity.js';
import { BusinessTranslationEntity } from '../entities/business-translation.entity.js';

export interface CreateBusinessListingRecordInput {
  readonly slug: string;
  readonly businessType: BusinessType;
  readonly ownerId: number | null;
  readonly placeId: number | null;
  readonly coverMediaId: number | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly websiteUrl: string | null;
  readonly address: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly openingHours: OpeningHours | null;
  readonly priceTier: number | null;
  readonly isFeatured: boolean;
  readonly isVerified: boolean;
}

export interface UpsertBusinessTranslationInput {
  readonly locale: BusinessTranslationEntity['locale'];
  readonly name: string;
  readonly shortDescription: string | null;
  readonly description: string;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
}

@Injectable()
export class BusinessListingRepository {
  public constructor(
    @InjectRepository(BusinessListingEntity)
    private readonly repository: Repository<BusinessListingEntity>,
    @InjectRepository(BusinessTranslationEntity)
    private readonly translationRepository: Repository<BusinessTranslationEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<BusinessListingEntity> {
    return manager ? manager.getRepository(BusinessListingEntity) : this.repository;
  }

  private translationRepo(manager?: EntityManager): Repository<BusinessTranslationEntity> {
    return manager ? manager.getRepository(BusinessTranslationEntity) : this.translationRepository;
  }

  public findById(id: number, manager?: EntityManager): Promise<BusinessListingEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByIdForUpdate(
    id: number,
    manager: EntityManager,
  ): Promise<BusinessListingEntity | null> {
    return this.repo(manager)
      .createQueryBuilder('business')
      .setLock('pessimistic_write')
      .where('business.id = :id', { id })
      .getOne();
  }

  public findByIdWithRelations(
    id: number,
    manager?: EntityManager,
  ): Promise<BusinessListingEntity | null> {
    return this.repo(manager).findOne({
      where: { id },
      relations: {
        place: true,
        translations: true,
      },
    });
  }

  public findBySlugWithRelations(
    slug: string,
    status?: BusinessStatus,
    manager?: EntityManager,
  ): Promise<BusinessListingEntity | null> {
    return this.repo(manager).findOne({
      where: status ? { slug, status } : { slug },
      relations: {
        place: true,
        translations: true,
      },
    });
  }

  public existsById(id: number, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ id });
  }

  public existsBySlug(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ slug });
  }

  public async findPublishedPaginated(
    query: ListBusinessesQuery,
  ): Promise<{ readonly items: readonly BusinessListingEntity[]; readonly totalItems: number }> {
    const qb = this.repository
      .createQueryBuilder('business')
      .select('business.id', 'id')
      .addSelect('business.isFeatured', 'isFeatured')
      .addSelect('business.publishedAt', 'publishedAt')
      .addSelect('business.createdAt', 'createdAt')
      .where('business.status = :status', { status: BUSINESS_STATUS.PUBLISHED });

    if (query.businessType !== undefined) {
      qb.andWhere('business.businessType = :businessType', {
        businessType: query.businessType,
      });
    }

    if (query.placeId !== undefined) {
      qb.andWhere('business.placeId = :placeId', { placeId: query.placeId });
    }

    if (query.isFeatured !== undefined) {
      qb.andWhere('business.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured === 'true',
      });
    }

    if (query.isVerified !== undefined) {
      qb.andWhere('business.isVerified = :isVerified', {
        isVerified: query.isVerified === 'true',
      });
    }

    if (
      query.minLat !== undefined &&
      query.maxLat !== undefined &&
      query.minLng !== undefined &&
      query.maxLng !== undefined
    ) {
      qb.andWhere('business.latitude IS NOT NULL AND business.longitude IS NOT NULL');
      qb.andWhere('business.latitude >= :minLat AND business.latitude <= :maxLat', {
        minLat: query.minLat,
        maxLat: query.maxLat,
      });
      qb.andWhere('business.longitude >= :minLng AND business.longitude <= :maxLng', {
        minLng: query.minLng,
        maxLng: query.maxLng,
      });
    }

    const countQb = qb.clone().select('COUNT(DISTINCT business.id)', 'total');
    const rawCount = await countQb.getRawOne<{ total: string }>();
    const totalItems = Number(rawCount?.total ?? 0);

    if (totalItems === 0) {
      return { items: [], totalItems: 0 };
    }

    const offset = (query.page - 1) * query.limit;
    const rawIds = await qb
      .orderBy('business.isFeatured', 'DESC')
      .addOrderBy('business.publishedAt', 'DESC', 'NULLS LAST')
      .addOrderBy('business.createdAt', 'DESC')
      .offset(offset)
      .limit(query.limit)
      .getRawMany<{ id: number }>();

    const ids = rawIds.map((row) => Number(row.id));
    if (ids.length === 0) {
      return { items: [], totalItems };
    }

    const loaded = await this.repository.find({
      where: { id: In(ids) },
      relations: {
        place: true,
        translations: true,
      },
    });

    const byId = new Map(loaded.map((item) => [item.id, item]));
    const ordered: BusinessListingEntity[] = [];
    for (const id of ids) {
      const match = byId.get(id);
      if (match) {
        ordered.push(match);
      }
    }

    return { items: ordered, totalItems };
  }

  public async findAllPaginated(
    query: ManageListBusinessesQuery,
  ): Promise<{ readonly items: readonly BusinessListingEntity[]; readonly totalItems: number }> {
    const qb = this.repository
      .createQueryBuilder('business')
      .select('business.id', 'id')
      .addSelect('business.updatedAt', 'updatedAt')
      .addSelect('business.createdAt', 'createdAt');

    if (query.status !== undefined) {
      qb.andWhere('business.status = :status', { status: query.status });
    }

    if (query.businessType !== undefined) {
      qb.andWhere('business.businessType = :businessType', {
        businessType: query.businessType,
      });
    }

    if (query.placeId !== undefined) {
      qb.andWhere('business.placeId = :placeId', { placeId: query.placeId });
    }

    if (query.isFeatured !== undefined) {
      qb.andWhere('business.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured === 'true',
      });
    }

    if (query.isVerified !== undefined) {
      qb.andWhere('business.isVerified = :isVerified', {
        isVerified: query.isVerified === 'true',
      });
    }

    if (query.search !== undefined) {
      const pattern = `%${query.search.replace(/[\\%_]/g, '\\$&')}%`;
      qb.leftJoin('business.translations', 'translation');
      qb.andWhere(
        '(business.slug ILIKE :search OR business.address ILIKE :search OR translation.name ILIKE :search)',
        { search: pattern },
      );
    }

    const countQb = qb.clone().select('COUNT(DISTINCT business.id)', 'total');
    const rawCount = await countQb.getRawOne<{ total: string }>();
    const totalItems = Number(rawCount?.total ?? 0);

    if (totalItems === 0) {
      return { items: [], totalItems: 0 };
    }

    const offset = (query.page - 1) * query.limit;
    const rawIds = await qb
      .distinct(true)
      .orderBy('business.updatedAt', 'DESC')
      .addOrderBy('business.id', 'DESC')
      .offset(offset)
      .limit(query.limit)
      .getRawMany<{ id: number }>();

    const ids = rawIds.map((row) => Number(row.id));
    if (ids.length === 0) {
      return { items: [], totalItems };
    }

    const loaded = await this.repository.find({
      where: { id: In(ids) },
      relations: {
        place: true,
        translations: true,
      },
    });

    const byId = new Map(loaded.map((item) => [item.id, item]));
    const ordered: BusinessListingEntity[] = [];
    for (const id of ids) {
      const match = byId.get(id);
      if (match) {
        ordered.push(match);
      }
    }

    return { items: ordered, totalItems };
  }

  public createAndSave(
    input: CreateBusinessListingRecordInput,
    manager?: EntityManager,
  ): Promise<BusinessListingEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      slug: input.slug,
      status: BUSINESS_STATUS.DRAFT,
      businessType: input.businessType,
      ownerId: input.ownerId,
      placeId: input.placeId,
      coverMediaId: input.coverMediaId,
      phone: input.phone,
      email: input.email,
      websiteUrl: input.websiteUrl,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      openingHours: input.openingHours,
      priceTier: input.priceTier,
      isFeatured: input.isFeatured,
      isVerified: input.isVerified,
      publishedAt: null,
      archivedAt: null,
    });
    return repository.save(entity);
  }

  public save(
    entity: BusinessListingEntity,
    manager?: EntityManager,
  ): Promise<BusinessListingEntity> {
    return this.repo(manager).save(entity);
  }

  public async upsertTranslations(
    businessListingId: number,
    inputs: readonly UpsertBusinessTranslationInput[],
    manager?: EntityManager,
  ): Promise<BusinessTranslationEntity[]> {
    const repository = this.translationRepo(manager);
    const existing = await repository.findBy({ businessListingId });
    const existingByLocale = new Map(existing.map((item) => [item.locale, item]));
    const toSave: BusinessTranslationEntity[] = [];

    for (const input of inputs) {
      const current = existingByLocale.get(input.locale);
      if (current) {
        current.name = input.name;
        current.shortDescription = input.shortDescription;
        current.description = input.description;
        current.seoTitle = input.seoTitle;
        current.seoDescription = input.seoDescription;
        toSave.push(current);
      } else {
        toSave.push(
          repository.create({
            businessListingId,
            locale: input.locale,
            name: input.name,
            shortDescription: input.shortDescription,
            description: input.description,
            seoTitle: input.seoTitle,
            seoDescription: input.seoDescription,
          }),
        );
      }
    }

    return repository.save(toSave);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
