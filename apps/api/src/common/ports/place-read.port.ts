import type { PlaceCategory } from '@borsa/shared';

export const PLACE_READ_PORT = Symbol('PLACE_READ_PORT');

export interface PlaceSummary {
  readonly id: number;
  readonly slug: string;
  readonly category: PlaceCategory;
  readonly nameRo: string;
  readonly isPublished: boolean;
}

export interface PlaceReadPort {
  findById(placeId: number): Promise<PlaceSummary | null>;
  existsById(placeId: number): Promise<boolean>;
}
