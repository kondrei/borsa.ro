import { Injectable } from '@nestjs/common';
import type { PlaceReadPort, PlaceSummary } from '../../../common/ports/place-read.port.js';
import { PlaceRepository } from '../repositories/place.repository.js';

@Injectable()
export class PlaceReadAdapter implements PlaceReadPort {
  public constructor(private readonly placeRepository: PlaceRepository) {}

  public async findById(placeId: number): Promise<PlaceSummary | null> {
    const place = await this.placeRepository.findById(placeId);
    if (!place) {
      return null;
    }

    return {
      id: place.id,
      slug: place.slug,
      category: place.category,
      nameRo: place.nameRo,
      isPublished: place.isPublished,
    };
  }

  public existsById(placeId: number): Promise<boolean> {
    return this.placeRepository.existsById(placeId);
  }
}
