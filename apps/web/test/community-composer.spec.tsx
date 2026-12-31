import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommunityPostComposer } from '@/components/features/community';
import { getCommunityDictionary } from '@/lib/i18n';

const roDict = getCommunityDictionary('ro');

describe('CommunityPostComposer — Quotas, Memorial Consent & Validation', () => {
  const fetchSpy = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchSpy);
    fetchSpy.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('displays monthly small-ad quota indicator and surfaces RFC 9457 quota-exceeded banner', async () => {
    const nowIso = new Date().toISOString();
    fetchSpy
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 1,
                authorId: 10,
                kind: 'small_ad',
                status: 'published',
                title: 'Anunț 1',
                body: 'Descriere suficient de lungă pentru anunț 1.',
                priceRon: 100,
                locationLabel: 'Borșa',
                mediaAssetId: null,
                contactName: null,
                contactPhone: null,
                contactEmail: null,
                memorialConsent: null,
                submittedAt: nowIso,
                publishedAt: nowIso,
                version: 1,
                createdAt: nowIso,
                updatedAt: nowIso,
              },
              {
                id: 2,
                authorId: 10,
                kind: 'small_ad',
                status: 'draft',
                title: 'Anunț 2',
                body: 'Descriere suficient de lungă pentru anunț 2.',
                priceRon: 200,
                locationLabel: 'Borșa',
                mediaAssetId: null,
                contactName: null,
                contactPhone: null,
                contactEmail: null,
                memorialConsent: null,
                submittedAt: null,
                publishedAt: null,
                version: 1,
                createdAt: nowIso,
                updatedAt: nowIso,
              },
            ],
            meta: {
              page: 1,
              limit: 50,
              totalItems: 2,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            type: 'https://borsa.ro/problems/unprocessable-entity',
            title: 'Unprocessable Entity',
            status: 422,
            detail: 'Monthly small ad quota (2) exceeded for the current calendar month.',
            instance: '/api/v1/community/posts',
            requestId: 'req-quota-422',
            timestamp: nowIso,
          }),
          {
            status: 422,
            headers: {
              'content-type': 'application/problem+json',
              'x-request-id': 'req-quota-422',
            },
          },
        ),
      );

    render(
      <CommunityPostComposer
        locale="ro"
        labels={{
          composer: roDict.composer,
          kinds: roDict.kinds,
          kindDescriptions: roDict.kindDescriptions,
        }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('small-ad-quota-card')).toHaveTextContent('2 / 2');
    });

    fireEvent.change(screen.getByLabelText(/Titlu/i), {
      target: { value: 'Al treilea anunț mică publicitate' },
    });
    fireEvent.change(screen.getByLabelText(/Descriere completă/i), {
      target: { value: 'Descriere detaliată pentru testul de limită lunară în Borșa.' },
    });
    fireEvent.click(screen.getByRole('button', { name: roDict.composer.submitReviewButton }));

    await waitFor(() => {
      expect(screen.getByText(/Monthly small ad quota \(2\) exceeded/i)).toBeInTheDocument();
    });
  });

  it('requires family-consent fields when creating a memorial post and submits valid lost_found', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [],
          meta: {
            page: 1,
            limit: 50,
            totalItems: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    render(
      <CommunityPostComposer
        locale="ro"
        labels={{
          composer: roDict.composer,
          kinds: roDict.kinds,
          kindDescriptions: roDict.kindDescriptions,
        }}
      />,
    );

    // Switch to memorial
    fireEvent.click(screen.getByRole('button', { name: new RegExp(roDict.kinds.memorial) }));
    expect(screen.getByText(roDict.composer.memorialPrivacyReassurance)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Titlu/i), {
      target: { value: 'Anunț comemorativ familie Pop' },
    });
    fireEvent.change(screen.getByLabelText(/Descriere completă/i), {
      target: { value: 'Slujba de înmormântare va avea loc vineri la ora 12:00 în Borșa.' },
    });

    // Submit without family consent -> blocked by strict Zod schema
    fireEvent.click(screen.getByRole('button', { name: roDict.composer.submitReviewButton }));
    await waitFor(() => {
      expect(screen.getByText(roDict.composer.validationSummary)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1); // Only the initial quota fetch, no POST sent

    // Switch to lost_found and save draft
    const nowIso = new Date().toISOString();
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 77,
          authorId: 10,
          kind: 'lost_found',
          status: 'draft',
          title: 'Chei găsite în Complex',
          body: 'Am găsit un set de chei lângă telecabina din Complexul Turistic Borșa.',
          priceRon: null,
          locationLabel: 'Complex Turistic',
          mediaAssetId: null,
          contactName: null,
          contactPhone: null,
          contactEmail: null,
          memorialConsent: null,
          submittedAt: null,
          publishedAt: null,
          version: 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: new RegExp(roDict.kinds.lost_found) }));
    fireEvent.change(screen.getByLabelText(/Titlu/i), {
      target: { value: 'Chei găsite în Complex' },
    });
    fireEvent.change(screen.getByLabelText(/Descriere completă/i), {
      target: { value: 'Am găsit un set de chei lângă telecabina din Complexul Turistic Borșa.' },
    });
    fireEvent.click(screen.getByRole('button', { name: roDict.composer.saveDraftButton }));

    await waitFor(() => {
      expect(screen.getByText(roDict.composer.createdDraftSuccess)).toBeInTheDocument();
    });
  });
});
