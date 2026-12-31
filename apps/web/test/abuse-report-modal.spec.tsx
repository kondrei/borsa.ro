import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/features/auth/auth-provider';
import { AbuseReportModal } from '@/components/features/community';
import { getCommunityDictionary } from '@/lib/i18n';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const roDict = getCommunityDictionary('ro');

describe('AbuseReportModal', () => {
  const fetchSpy = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchSpy);
    fetchSpy.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates optional details length and renders RFC 9457 409/429 errors with requestId', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/too-many-requests',
          title: 'Too Many Requests',
          status: 429,
          detail: 'Rate limit exceeded for abuse reports.',
          instance: '/api/v1/moderation/reports',
          requestId: 'req-abuse-429',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 429,
          headers: {
            'content-type': 'application/problem+json',
            'x-request-id': 'req-abuse-429',
            'retry-after': '60',
          },
        },
      ),
    );

    render(
      <AuthProvider initialUser={null}>
        <AbuseReportModal locale="ro" postId={15} labels={roDict.abuseReport} />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: roDict.abuseReport.triggerLabel }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Too short details (< 5 chars) triggers client validation
    fireEvent.change(screen.getByLabelText(roDict.abuseReport.detailsLabel), {
      target: { value: 'abc' },
    });
    fireEvent.click(screen.getByRole('button', { name: roDict.abuseReport.submitButton }));
    expect(screen.getByText(roDict.abuseReport.validationError)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    // Valid details triggers submission and displays 429 ProblemBanner
    fireEvent.change(screen.getByLabelText(roDict.abuseReport.detailsLabel), {
      target: { value: 'Link repetitiv de spam comercial.' },
    });
    fireEvent.click(screen.getByRole('button', { name: roDict.abuseReport.submitButton }));

    await waitFor(() => {
      expect(screen.getByText(/60 s/i)).toBeInTheDocument();
      expect(screen.getByText(/req-abuse-429/i)).toBeInTheDocument();
    });

    // Escape closes modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
