import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateTagRequest,
  TagListResponse,
  TagResponse,
  UpdateTagRequest,
} from './content.dto.js';
import { ContentMapper } from './content.mapper.js';
import { TagRepository } from './repositories/tag.repository.js';

@Injectable()
export class TagsService {
  public constructor(
    private readonly tagRepository: TagRepository,
    private readonly mapper: ContentMapper,
  ) {}

  public async list(): Promise<TagListResponse> {
    const tags = await this.tagRepository.findAll();
    return {
      items: tags.map((tag) => this.mapper.toTagResponse(tag)),
    };
  }

  public async create(input: CreateTagRequest): Promise<TagResponse> {
    const slugExists = await this.tagRepository.existsBySlug(input.slug);
    if (slugExists) {
      throw new ConflictException(`Tag slug "${input.slug}" is already in use.`);
    }

    const nameExists = await this.tagRepository.existsByName(input.name);
    if (nameExists) {
      throw new ConflictException(`Tag name "${input.name}" is already in use.`);
    }

    const created = await this.tagRepository.createAndSave({
      slug: input.slug,
      name: input.name,
    });

    return this.mapper.toTagResponse(created);
  }

  public async update(id: number, input: UpdateTagRequest): Promise<TagResponse> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new NotFoundException('Tag not found.');
    }

    if (input.slug !== undefined && input.slug !== tag.slug) {
      const slugExists = await this.tagRepository.existsBySlug(input.slug);
      if (slugExists) {
        throw new ConflictException(`Tag slug "${input.slug}" is already in use.`);
      }
      tag.slug = input.slug;
    }

    if (input.name !== undefined && input.name !== tag.name) {
      const nameExists = await this.tagRepository.existsByName(input.name);
      if (nameExists) {
        throw new ConflictException(`Tag name "${input.name}" is already in use.`);
      }
      tag.name = input.name;
    }

    const saved = await this.tagRepository.save(tag);
    return this.mapper.toTagResponse(saved);
  }

  public async deleteById(id: number): Promise<{ readonly deleted: true; readonly id: number }> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new NotFoundException('Tag not found.');
    }

    await this.tagRepository.softDeleteById(tag.id);
    return { deleted: true, id: tag.id };
  }
}
