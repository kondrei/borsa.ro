import type { BusinessListingResponse } from '@borsa/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OwnerListingEditor } from '@/components/features/dashboard';
import { ApiProblemError } from '@/lib/api';
import { getDashboardDictionary } from '@/lib/i18n';

const { fetchOwnerListingByIdMock, updateOwnerListingMock } = vi.hoisted(() => ({
  fetchOwnerListingByIdMock: vi.fn(),
  updateOwnerListingMock: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    fetchOwnerListingById: fetchOwnerListingByIdMock,
    updateOwnerListing: updateOwnerListingMock,
  };
});

const dict = getDashboardDictionary('ro');

const SAMPLE_LISTING: BusinessListingResponse = {
  id: 12,
  slug: 'pensiunea-rodna',
  status: 'published',
  businessType: 'accommodation',
  ownerId: 5,
  place: null,
  coverMediaId: null,
  phone: '+40 740 111 222',
  email: 'contact@rodna.ro',
  websiteUrl: 'https://rodna.ro',
  address: 'Str. Victoriei 42, Borșa',
  latitude: 47.6542,
  longitude: 24.6634,
  openingHours: {
    mon: { closed: false, open24h: false, ranges: [{ open: '09:00', close: '18:00' }] },
  },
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
    name: 'Pensiunea Rodna',
    shortDescription: 'Cazare tradițională.',
    description: 'Pensiune familială cu vedere spre Munții Rodnei.',
    seoTitle: null,
    seoDescription: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  publishedAt: '2026-01-02T00:00:00.000Z',
  archivedAt: null,
  version: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

describe('OwnerListingEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchOwnerListingByIdMock.mockResolvedValue(SAMPLE_LISTING);
  });

  it('loads listing, updates openingHours & metadata, and submits PATCH payload', async () => {
    updateOwnerListingMock.mockResolvedValue(SAMPLE_LISTING);

    render(
      <OwnerListingEditor
        locale="ro"
        listingId={12}
        labels={dict.ownerEditor}
        openingHoursLabels={dict.openingHours}
        mediaLabels={dict.media}
      />,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Pensiunea Rodna')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(new RegExp(dict.ownerEditor.addressLabel)), {
      target: { value: 'Str. Libertății 99, Borșa' },
    });

    fireEvent.click(screen.getByRole('button', { name: dict.ownerEditor.saveCta }));

    await waitFor(() => {
      expect(updateOwnerListingMock).toHaveBeenCalledWith(
        12,
        expect.objectContaining({
          address: 'Str. Libertății 99, Borșa',
          openingHours: expect.objectContaining({
            mon: { closed: false, open24h: false, ranges: [{ open: '09:00', close: '18:00' }] },
          }),
        }),
      );
      expect(screen.getByText(dict.ownerEditor.savedNotice)).toBeInTheDocument();
    });
  });

  it('renders RFC 9457 403 ownership error banner with x-request-id', async () => {
    updateOwnerListingMock.mockRejectedValueOnce(
      new ApiProblemError({
        type: 'https://borsa.ro/problems/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: 'Nu deții permisiuni de editare pentru această listare.',
        instance: '/api/owner/listings/12',
        requestId: 'req-owner-403',
        timestamp: '2026-12-31T12:00:00.000Z',
      }),
    );

    render(
      <OwnerListingEditor
        locale="ro"
        listingId={12}
        labels={dict.ownerEditor}
        openingHoursLabels={dict.openingHours}
        mediaLabels={dict.media}
      />,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Pensiunea Rodna')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: dict.ownerEditor.saveCta }));

    await waitFor(() => {
      expect(
        screen.getByText('Nu deții permisiuni de editare pentru această listare.'),
      ).toBeInTheDocument();
      expect(screen.getByText(/req-owner-403/)).toBeInTheDocument();
    });
  });
});
