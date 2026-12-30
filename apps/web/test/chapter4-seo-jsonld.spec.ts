import { describe, expect, it } from 'vitest';
import type { BusinessListingResponse, EventResponse } from '@borsa/shared';
import {
  buildEventJsonLd,
  buildLocalBusinessJsonLd,
  buildLocalizedMetadata,
  serializeJsonLd,
} from '@/lib/seo';

const SAMPLE_BUSINESS: BusinessListingResponse = {
  id: 1,
  slug: 'pensiunea-rodna',
  status: 'published',
  businessType: 'accommodation',
  ownerId: null,
  place: null,
  coverMediaId: null,
  phone: '+40262342100',
  email: 'contact@pensiunea-rodna.ro',
  websiteUrl: 'https://pensiunea-rodna.ro',
  address: 'Str. Victoriei 42, Borșa',
  latitude: 47.6542,
  longitude: 24.6634,
  openingHours: null,
  priceTier: 2,
  isFeatured: true,
  isVerified: true,
  requestedLocale: 'ro',
  resolvedLocale: 'ro',
  isFallbackLocale: false,
  availableLocales: ['ro'],
  translation: {
    id: 1,
    locale: 'ro',
    name: 'Pensiunea </script><script>alert(1)</script>',
    shortDescription: 'Cazare montană',
    description: 'Descriere detaliată',
    seoTitle: null,
    seoDescription: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  publishedAt: '2026-12-01T10:00:00.000Z',
  archivedAt: null,
  version: 1,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const SAMPLE_EVENT: EventResponse = {
  id: 5,
  slug: 'festival-borsa',
  category: 'festival',
  status: 'published',
  organizerId: 1,
  placeId: null,
  coverMediaId: null,
  startsAt: '2026-12-26T16:00:00.000Z',
  endsAt: '2026-12-26T20:00:00.000Z',
  isAllDay: false,
  isFeatured: true,
  venueName: 'Centru Borșa',
  venueAddress: 'Str. Libertății 1',
  latitude: 47.6553,
  longitude: 24.6632,
  ticketUrl: 'https://borsa.ro/tickets',
  publishedAt: '2026-12-01T10:00:00.000Z',
  cancelledAt: null,
  archivedAt: null,
  requestedLocale: 'ro',
  resolvedLocale: 'ro',
  translation: {
    locale: 'ro',
    title: 'Festival </script>',
    summary: 'Rezumat',
    description: 'Detalii complete',
    venueNote: null,
  },
  availableLocales: ['ro'],
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

describe('Chapter 4 SEO metadata & JSON-LD escaping', () => {
  it('escapes `<` to `\\u003c` in LocalBusiness and Event JSON-LD', () => {
    const businessLd = buildLocalBusinessJsonLd(
      SAMPLE_BUSINESS,
      'ro',
      '/images/heroes/valley-clear-dusk-autumn.jpg',
    );
    const businessJson = serializeJsonLd(businessLd);
    expect(businessJson).not.toContain('</script>');
    expect(businessJson).toContain('\\u003c/script>');
    expect(businessLd['@type']).toBe('LocalBusiness');

    const eventLd = buildEventJsonLd(
      SAMPLE_EVENT,
      'ro',
      '/images/heroes/slopes-snow-night-winter.jpg',
    );
    const eventJson = serializeJsonLd(eventLd);
    expect(eventJson).not.toContain('</script>');
    expect(eventJson).toContain('\\u003c/script>');
    expect(eventLd['@type']).toBe('Event');
  });

  it('builds canonical and hreflang alternates for ro/en/it', () => {
    const meta = buildLocalizedMetadata({
      locale: 'en',
      pathname: '/firme/pensiunea-rodna',
      title: 'Pensiunea Rodna',
      description: 'Guesthouse in Borșa',
    });

    expect(meta.alternates?.canonical).toContain('/en/firme/pensiunea-rodna');
    expect(meta.alternates?.languages).toMatchObject({
      ro: expect.stringContaining('/ro/firme/pensiunea-rodna'),
      en: expect.stringContaining('/en/firme/pensiunea-rodna'),
      it: expect.stringContaining('/it/firme/pensiunea-rodna'),
      'x-default': expect.stringContaining('/ro/firme/pensiunea-rodna'),
    });
  });
});
