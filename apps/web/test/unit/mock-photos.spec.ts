import { describe, expect, it } from 'vitest';
import { buildUnsplashPhotoUrl, getMockPhotoUrl } from '@/lib/media';

describe('Mock photo URL generator', () => {
  it('generates direct topic-targeted Unsplash CDN URLs', () => {
    expect(getMockPhotoUrl('mountains')).toBe(
      'https://images.unsplash.com/photo-1738616984640-59bbfc7d0c6a?auto=format&fit=crop&w=1920&h=1080&q=80',
    );
    expect(getMockPhotoUrl('road_conditions')).toBe(
      'https://images.unsplash.com/photo-1711004282102-20b24e932393?auto=format&fit=crop&w=960&h=640&q=80',
    );
    expect(getMockPhotoUrl('chalet_directory')).toBe(
      'https://images.unsplash.com/photo-1711009662152-4ce620c308ec?auto=format&fit=crop&w=960&h=640&q=80',
    );
  });

  it('supports custom dimensions and quality overrides', () => {
    const url = buildUnsplashPhotoUrl({
      photoId: 'photo-1531804055935-76f44d7c3621',
      width: 1200,
      height: 800,
      quality: 85,
    });

    expect(url).toBe(
      'https://images.unsplash.com/photo-1531804055935-76f44d7c3621?auto=format&fit=crop&w=1200&h=800&q=85',
    );
  });
});
