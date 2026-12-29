import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { CategoryEntity } from '../entities/category.entity.js';

export interface CreateCategoryInput {
  readonly slug: string;
  readonly nameRo: string;
  readonly nameEn: string | null;
  readonly nameIt: string | null;
  readonly descriptionRo: string | null;
  readonly sortOrder: number;
}

@Injectable()
export class CategoryRepository {
  public constructor(
    @InjectRepository(CategoryEntity)
    private readonly repository: Repository<CategoryEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<CategoryEntity> {
    return manager ? manager.getRepository(CategoryEntity) : this.repository;
  }

  public findAll(manager?: EntityManager): Promise<CategoryEntity[]> {
    return this.repo(manager).find({
      order: { sortOrder: 'ASC', nameRo: 'ASC' },
    });
  }

  public findById(id: number, manager?: EntityManager): Promise<CategoryEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findBySlug(slug: string, manager?: EntityManager): Promise<CategoryEntity | null> {
    return this.repo(manager).findOneBy({ slug });
  }

  public existsById(id: number, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ id });
  }

  public existsBySlug(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ slug });
  }

  public existsByNameRo(nameRo: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ nameRo });
  }

  public createAndSave(
    input: CreateCategoryInput,
    manager?: EntityManager,
  ): Promise<CategoryEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      slug: input.slug,
      nameRo: input.nameRo,
      nameEn: input.nameEn,
      nameIt: input.nameIt,
      descriptionRo: input.descriptionRo,
      sortOrder: input.sortOrder,
    });
    return repository.save(entity);
  }

  public save(entity: CategoryEntity, manager?: EntityManager): Promise<CategoryEntity> {
    return this.repo(manager).save(entity);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
