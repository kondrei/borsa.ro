export type MockPhotoTopic =
  | 'mountains'
  | 'road_conditions'
  | 'ski_slopes'
  | 'tourist_trail'
  | 'townhall'
  | 'chalet_directory'
  | 'events'
  | 'community';

export interface MockPhotoOptions {
  width?: number | undefined;
  height?: number | undefined;
  quality?: number | undefined;
}

export interface BuildUnsplashPhotoUrlInput extends MockPhotoOptions {
  photoId: string;
}

interface MockPhotoPreset {
  photoId: string;
  defaultWidth: number;
  defaultHeight: number;
}

/**
 * Temporary Chapter 1 mock photo presets using direct Unsplash CDN URLs (`images.unsplash.com`).
 * Replace with local photographers' uploaded MediaAsset URLs from apps/api in later chapters.
 */
const MOCK_PHOTO_PRESETS: Record<MockPhotoTopic, MockPhotoPreset> = {
  mountains: {
    photoId: 'photo-1738616984640-59bbfc7d0c6a',
    defaultWidth: 1920,
    defaultHeight: 1080,
  },
  road_conditions: {
    photoId: 'photo-1711004282102-20b24e932393',
    defaultWidth: 960,
    defaultHeight: 640,
  },
  ski_slopes: {
    photoId: 'photo-1758439375835-6351d13148b5',
    defaultWidth: 960,
    defaultHeight: 640,
  },
  tourist_trail: {
    photoId: 'photo-1531804055935-76f44d7c3621',
    defaultWidth: 960,
    defaultHeight: 640,
  },
  townhall: {
    photoId: 'photo-1542314831-068cd1dbfeeb',
    defaultWidth: 960,
    defaultHeight: 640,
  },
  chalet_directory: {
    photoId: 'photo-1711009662152-4ce620c308ec',
    defaultWidth: 960,
    defaultHeight: 640,
  },
  events: {
    photoId: 'photo-1757512601283-e67e769a1f6e',
    defaultWidth: 960,
    defaultHeight: 640,
  },
  community: {
    photoId: 'photo-1757512601283-e67e769a1f6e',
    defaultWidth: 960,
    defaultHeight: 640,
  },
};

export function buildUnsplashPhotoUrl(input: BuildUnsplashPhotoUrlInput): string {
  const width = Math.max(100, Math.round(input.width ?? 960));
  const height = Math.max(100, Math.round(input.height ?? 640));
  const quality = Math.min(100, Math.max(10, Math.round(input.quality ?? 80)));
  const normalizedId = input.photoId.trim().replace(/^\/+/, '');

  return `https://images.unsplash.com/${normalizedId}?auto=format&fit=crop&w=${width}&h=${height}&q=${quality}`;
}

export function getMockPhotoUrl(topic: MockPhotoTopic, options: MockPhotoOptions = {}): string {
  const preset = MOCK_PHOTO_PRESETS[topic];
  return buildUnsplashPhotoUrl({
    photoId: preset.photoId,
    width: options.width ?? preset.defaultWidth,
    height: options.height ?? preset.defaultHeight,
    quality: options.quality,
  });
}
