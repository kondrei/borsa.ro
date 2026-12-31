import type {
  AbuseReportResponse,
  BusinessClaimResponse,
  CommunityPostDetailResponse,
} from '@borsa/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ModerationClaimsPanel,
  ModerationPostsPanel,
  ModerationReportsPanel,
} from '@/components/features/dashboard';
import { ApiProblemError } from '@/lib/api';
import { getDashboardDictionary } from '@/lib/i18n';

const {
  fetchModerationQueueMock,
  fetchPostModerationDecisionsMock,
  submitModerationDecisionMock,
  fetchAbuseReportsMock,
  reviewAbuseReportMock,
  fetchModerationClaimsMock,
  reviewBusinessClaimMock,
} = vi.hoisted(() => ({
  fetchModerationQueueMock: vi.fn(),
  fetchPostModerationDecisionsMock: vi.fn(),
  submitModerationDecisionMock: vi.fn(),
  fetchAbuseReportsMock: vi.fn(),
  reviewAbuseReportMock: vi.fn(),
  fetchModerationClaimsMock: vi.fn(),
  reviewBusinessClaimMock: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    fetchModerationQueue: fetchModerationQueueMock,
    fetchPostModerationDecisions: fetchPostModerationDecisionsMock,
    submitModerationDecision: submitModerationDecisionMock,
    fetchAbuseReports: fetchAbuseReportsMock,
    reviewAbuseReport: reviewAbuseReportMock,
    fetchModerationClaims: fetchModerationClaimsMock,
    reviewBusinessClaim: reviewBusinessClaimMock,
  };
});

const modDict = getDashboardDictionary('ro').moderation;

const MEMORIAL_POST: CommunityPostDetailResponse = {
  id: 88,
  authorId: 14,
  kind: 'memorial',
  status: 'pending_review',
  title: 'În memoria lui Ion Popescu',
  body: 'Cu adâncă durere anunțăm trecerea în neființă.',
  priceRon: null,
  locationLabel: 'Borșa',
  mediaAssetId: null,
  contactName: 'Maria Popescu',
  contactPhone: '+40 744 000 111',
  contactEmail: null,
  memorialConsent: {
    familyContactName: 'Maria Popescu',
    familyRelationship: 'Fiică',
    familyContactPhone: '+40 744 000 111',
    consentConfirmed: true,
    notes: 'Confirmat telefonic.',
    recordedAt: '2026-12-30T10:00:00.000Z',
  },
  submittedAt: '2026-12-30T10:05:00.000Z',
  publishedAt: null,
  version: 1,
  createdAt: '2026-12-30T10:00:00.000Z',
  updatedAt: '2026-12-30T10:05:00.000Z',
};

const SAMPLE_REPORT: AbuseReportResponse = {
  id: 31,
  targetType: 'community_post',
  targetId: 88,
  reporterId: 9,
  reason: 'spam',
  details: 'Conținut duplicat',
  status: 'open',
  reviewedById: null,
  reviewedAt: null,
  resolutionNote: null,
  version: 1,
  createdAt: '2026-12-30T11:00:00.000Z',
  updatedAt: '2026-12-30T11:00:00.000Z',
};

const SAMPLE_CLAIM: BusinessClaimResponse = {
  id: 19,
  businessListingId: 12,
  claimantUserId: 7,
  status: 'pending',
  evidenceNote: 'Sunt administratorul firmei, CUI RO12345678.',
  evidenceMediaId: null,
  reviewedByUserId: null,
  reviewedAt: null,
  reviewNote: null,
  version: 1,
  createdAt: '2026-12-30T09:00:00.000Z',
  updatedAt: '2026-12-30T09:00:00.000Z',
};

const EMPTY_META = {
  page: 1,
  limit: 30,
  totalItems: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

describe('Moderation Triage Panels', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays memorial family-consent on --memorial-surface and handles 409 Conflict on decision', async () => {
    fetchModerationQueueMock.mockResolvedValue({ items: [MEMORIAL_POST], meta: EMPTY_META });
    fetchPostModerationDecisionsMock.mockResolvedValue([]);
    submitModerationDecisionMock.mockRejectedValueOnce(
      new ApiProblemError({
        type: 'https://borsa.ro/problems/conflict',
        title: 'Conflict',
        status: 409,
        detail: 'Illegal moderation state transition.',
        instance: '/api/moderation/posts/88/decisions',
        requestId: 'req-mod-409',
        timestamp: '2026-12-31T12:00:00.000Z',
      }),
    );

    render(
      <ModerationPostsPanel
        locale="ro"
        labels={modDict.posts}
        genericError={modDict.genericError}
        requestIdLabel={modDict.requestIdLabel}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('În memoria lui Ion Popescu')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: modDict.posts.inspectCta }));

    await waitFor(() => {
      expect(screen.getByTestId('memorial-consent-card')).toBeInTheDocument();
      expect(screen.getByText('Fiică')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: modDict.posts.approveCta }));

    await waitFor(() => {
      expect(screen.getByText('Illegal moderation state transition.')).toBeInTheDocument();
      expect(screen.getByText(/req-mod-409/)).toBeInTheDocument();
    });
  });

  it('resolves abuse reports with audit note', async () => {
    fetchAbuseReportsMock.mockResolvedValue({ items: [SAMPLE_REPORT], meta: EMPTY_META });
    reviewAbuseReportMock.mockResolvedValue({ ...SAMPLE_REPORT, status: 'resolved_action_taken' });

    render(
      <ModerationReportsPanel
        locale="ro"
        labels={modDict.reports}
        genericError={modDict.genericError}
        requestIdLabel={modDict.requestIdLabel}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Conținut duplicat')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(modDict.reports.resolutionNoteLabel), {
      target: { value: 'Postare verificată și eliminată.' },
    });
    fireEvent.click(screen.getByRole('button', { name: modDict.reports.resolveCta }));

    await waitFor(() => {
      expect(reviewAbuseReportMock).toHaveBeenCalledWith(31, {
        status: 'resolved_action_taken',
        resolutionNote: 'Postare verificată și eliminată.',
        flagTargetPost: false,
      });
    });
  });

  it('shows role-promotion notice, requires reason on reject, and approves claim', async () => {
    fetchModerationClaimsMock.mockResolvedValue({ items: [SAMPLE_CLAIM], meta: EMPTY_META });
    reviewBusinessClaimMock.mockResolvedValue({ ...SAMPLE_CLAIM, status: 'approved' });

    render(
      <ModerationClaimsPanel
        locale="ro"
        labels={modDict.claims}
        genericError={modDict.genericError}
        requestIdLabel={modDict.requestIdLabel}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(modDict.claims.promotionNotice)).toBeInTheDocument();
    });

    // Reject without reason should show validation error
    fireEvent.click(screen.getByRole('button', { name: modDict.claims.rejectCta }));
    await waitFor(() => {
      expect(screen.getByText(modDict.claims.rejectReasonRequiredError)).toBeInTheDocument();
    });
    expect(reviewBusinessClaimMock).not.toHaveBeenCalled();

    // Approve claim
    fireEvent.click(screen.getByRole('button', { name: modDict.claims.approveCta }));
    await waitFor(() => {
      expect(reviewBusinessClaimMock).toHaveBeenCalledWith(19, { decision: 'approved' });
    });
  });
});
