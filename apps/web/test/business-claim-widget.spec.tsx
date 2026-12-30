import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUserResponse, BusinessClaimResponse } from '@borsa/shared';
import { AuthProvider } from '@/components/features/auth/auth-provider';
import { BusinessClaimWidget } from '@/components/features/directory';
import { ApiProblemError } from '@/lib/api';
import { getDictionary } from '@/lib/i18n';

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    refresh: vi.fn(),
  }),
}));

const fetchMyBusinessClaimsMock = vi.fn();
const submitBusinessClaimMock = vi.fn();
const withdrawBusinessClaimMock = vi.fn();

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    fetchMyBusinessClaims: (...args: unknown[]) => fetchMyBusinessClaimsMock(...args),
    submitBusinessClaim: (...args: unknown[]) => submitBusinessClaimMock(...args),
    withdrawBusinessClaim: (...args: unknown[]) => withdrawBusinessClaimMock(...args),
  };
});

const SAMPLE_USER: AuthUserResponse = {
  id: 7,
  email: 'owner@borsa.ro',
  displayName: 'Ion Popescu',
  role: 'member',
  status: 'active',
  emailVerifiedAt: '2026-12-01T10:00:00.000Z',
  lastLoginAt: '2026-12-30T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const SAMPLE_CLAIM: BusinessClaimResponse = {
  id: 42,
  businessListingId: 10,
  claimantUserId: 7,
  status: 'pending',
  evidenceNote: 'Administrator Pensiunea Rodna CUI RO12345678',
  evidenceMediaId: null,
  reviewedByUserId: null,
  reviewedAt: null,
  reviewNote: null,
  version: 1,
  createdAt: '2026-12-30T10:00:00.000Z',
  updatedAt: '2026-12-30T10:00:00.000Z',
};

describe('BusinessClaimWidget', () => {
  const dict = getDictionary('ro');

  beforeEach(() => {
    fetchMyBusinessClaimsMock.mockReset();
    submitBusinessClaimMock.mockReset();
    withdrawBusinessClaimMock.mockReset();
  });

  it('shows sign-in CTA for unauthenticated visitors', () => {
    render(
      <AuthProvider initialUser={null}>
        <BusinessClaimWidget
          locale="ro"
          businessId={10}
          businessSlug="pensiunea-rodna"
          ownerId={null}
          labels={dict.directory.claim}
        />
      </AuthProvider>,
    );

    const loginLink = screen.getByTestId('claim-login-cta');
    expect(loginLink).toHaveAttribute(
      'href',
      '/ro/auth/login?next=%2Fro%2Ffirme%2Fpensiunea-rodna',
    );
  });

  it('validates minimum note length, submits claim, and displays RFC 9457 409 error', async () => {
    fetchMyBusinessClaimsMock.mockResolvedValue({
      items: [],
      meta: {
        page: 1,
        limit: 50,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    submitBusinessClaimMock.mockRejectedValueOnce(
      new ApiProblemError({
        type: 'https://borsa.ro/problems/conflict',
        title: 'Conflict',
        status: 409,
        detail: 'Business listing is already owned.',
        instance: '/api/directory/claims',
        requestId: 'req-409-ui',
        timestamp: '2026-12-30T20:00:00.000Z',
      }),
    );

    render(
      <AuthProvider initialUser={SAMPLE_USER}>
        <BusinessClaimWidget
          locale="ro"
          businessId={10}
          businessSlug="pensiunea-rodna"
          ownerId={null}
          labels={dict.directory.claim}
        />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('submit-claim-button')).toBeInTheDocument();
    });

    // Too short -> client Zod validation
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'short' } });
    fireEvent.click(screen.getByTestId('submit-claim-button'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      dict.directory.claim.evidenceMinLengthError,
    );
    expect(submitBusinessClaimMock).not.toHaveBeenCalled();

    // Valid note -> hits API -> 409 RFC 9457 banner with requestId
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Administrator Pensiunea Rodna, CUI RO12345678.' },
    });
    fireEvent.click(screen.getByTestId('submit-claim-button'));

    await waitFor(() => {
      expect(screen.getByText('Business listing is already owned.')).toBeInTheDocument();
    });
    expect(screen.getByText(/req-409-ui/)).toBeInTheDocument();
  });

  it('displays pending claim and allows withdrawing it', async () => {
    fetchMyBusinessClaimsMock.mockResolvedValue({
      items: [SAMPLE_CLAIM],
      meta: {
        page: 1,
        limit: 50,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    withdrawBusinessClaimMock.mockResolvedValueOnce({
      ...SAMPLE_CLAIM,
      status: 'withdrawn',
    });

    render(
      <AuthProvider initialUser={SAMPLE_USER}>
        <BusinessClaimWidget
          locale="ro"
          businessId={10}
          businessSlug="pensiunea-rodna"
          ownerId={null}
          labels={dict.directory.claim}
        />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('pending-claim-card')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('withdraw-claim-button'));

    await waitFor(() => {
      expect(screen.getByText(dict.directory.claim.withdrawSuccess)).toBeInTheDocument();
    });
  });
});
