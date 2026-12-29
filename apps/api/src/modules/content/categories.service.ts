import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CategoryListResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from './content.dto.js';
import { ContentMapper } from './content.mapper.js';
import { CategoryRepository } from './repositories/category.repository.js';

@Injectable()
export class CategoriesService {
  public constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly mapper: ContentMapper,
  ) {}

  public async list(): Promise<CategoryListResponse> {
    const categories = await this.categoryRepository.findAll();
    return {
      items: categories.map((category) => this.mapper.toCategoryResponse(category)),
    };
  }

  public async create(input: CreateCategoryRequest): Promise<CategoryResponse> {
    const slugExists = await this.categoryRepository.existsBySlug(input.slug);
    if (slugExists) {
      throw new ConflictException(`Category slug "${input.slug}" is already in use.`);
    }

    const nameExists = await this.categoryRepository.existsByNameRo(input.nameRo);
    if (nameExists) {
      throw new ConflictException(`Category name "${input.nameRo}" is already in use.`);
    }

    const created = await this.categoryRepository.createAndSave({
      slug: input.slug,
      nameRo: input.nameRo,
      nameEn: input.nameEn ?? null,
      nameIt: input.nameIt ?? null,
      descriptionRo: input.descriptionRo ?? null,
      sortOrder: input.sortOrder,
    });

    return this.mapper.toCategoryResponse(created);
  }

  public async update(id: number, input: UpdateCategoryRequest): Promise<CategoryResponse> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Category not found.');
    }

    if (input.slug !== undefined && input.slug !== category.slug) {
      const slugExists = await this.categoryRepository.existsBySlug(input.slug);
      if (slugExists) {
        throw new ConflictException(`Category slug "${input.slug}" is already in use.`);
      }
      category.slug = input.slug;
    }

    if (input.nameRo !== undefined && input.nameRo !== category.nameRo) {
      const nameExists = await this.categoryRepository.existsByNameRo(input.nameRo);
      if (nameExists) {
        throw new ConflictException(`Category name "${input.nameRo}" is already in use.`);
      }
      category.nameRo = input.nameRo;
    }
    if (input.nameEn !== undefined) {
      category.nameEn = input.nameEn;
    }
    if (input.nameIt !== undefined) {
      category.nameIt = input.nameIt;
    }
    if (input.descriptionRo !== undefined) {
      category.descriptionRo = input.descriptionRo;
    }
    if (input.sortOrder !== undefined) {
      category.sortOrder = input.sortOrder;
    }

    const saved = await this.categoryRepository.save(category);
    return this.mapper.toCategoryResponse(saved);
  }

  public async deleteById(id: number): Promise<{ readonly deleted: true; readonly id: number }> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Category not found.');
    }

    await this.categoryRepository.softDeleteById(category.id);
    return { deleted: true, id: category.id };
  }
}
