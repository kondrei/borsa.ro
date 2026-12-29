import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type EntityManager, type Repository } from 'typeorm';
import { TagEntity } from '../entities/tag.entity.js';

export interface CreateTagInput {
  readonly slug: string;
  readonly name: string;
}

@Injectable()
export class TagRepository {
  public constructor(
    @InjectRepository(TagEntity)
    private readonly repository: Repository<TagEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<TagEntity> {
    return manager ? manager.getRepository(TagEntity) : this.repository;
  }

  public findAll(manager?: EntityManager): Promise<TagEntity[]> {
    return this.repo(manager).find({
      order: { name: 'ASC' },
    });
  }

  public findById(id: number, manager?: EntityManager): Promise<TagEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByIds(ids: readonly number[], manager?: EntityManager): Promise<TagEntity[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.repo(manager).findBy({ id: In([...ids]) });
  }

  public findBySlug(slug: string, manager?: EntityManager): Promise<TagEntity | null> {
    return this.repo(manager).findOneBy({ slug });
  }

  public existsBySlug(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ slug });
  }

  public existsByName(name: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ name });
  }

  public createAndSave(input: CreateTagInput, manager?: EntityManager): Promise<TagEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      slug: input.slug,
      name: input.name,
    });
    return repository.save(entity);
  }

  public save(entity: TagEntity, manager?: EntityManager): Promise<TagEntity> {
    return this.repo(manager).save(entity);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
