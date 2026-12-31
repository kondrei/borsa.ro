import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NewsletterConfirmClient,
  NewsletterPreferencesClient,
  NewsletterSignupWidget,
  NewsletterUnsubscribeClient,
} from '@/components/features/newsletter';
import { getNewsletterDictionary } from '@/lib/i18n';

const roNews = getNewsletterDictionary('ro');
const VALID_TOKEN = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';

describe('Newsletter Signup, Double Opt-In, Preferences & RFC 8058 Unsubscribe', () => {
  const originalEnv = { ...process.env };
  const fetchSpy = vi.fn();

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3001';
    process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
    vi.stubGlobal('fetch', fetchSpy);
    fetchSpy.mockReset();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it('submits footer newsletter signup and shows double opt-in confirmation guidance', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'pending_confirmation',
          message: 'Confirmation email dispatched. Please confirm your subscription.',
        }),
        { status: 202, headers: { 'content-type': 'application/json' } },
      ),
    );

    render(
      <NewsletterSignupWidget
        locale="ro"
        labels={{ signup: roNews.signup, topics: roNews.topics }}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText(roNews.signup.emailPlaceholder), {
      target: { value: 'turist@borsa.ro' },
    });
    fireEvent.click(screen.getByLabelText(roNews.signup.consentLabel));
    fireEvent.click(screen.getByRole('button', { name: roNews.signup.submitButton }));

    await waitFor(() => {
      expect(screen.getByText(roNews.signup.pendingTitle)).toBeInTheDocument();
    });
  });

  it('confirms a valid double opt-in token and renders RFC 9457 error on expired token', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'confirmed',
          message: 'Newsletter subscription confirmed.',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const { unmount } = render(
      <NewsletterConfirmClient locale="ro" token={VALID_TOKEN} labels={roNews.confirm} />,
    );

    await waitFor(() => {
      expect(screen.getByText(roNews.confirm.successTitle)).toBeInTheDocument();
    });

    unmount();

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/bad-request',
          title: 'Bad Request',
          status: 400,
          detail: 'Confirmation token has expired',
          instance: '/api/v1/newsletter/confirm',
          requestId: 'req-exp-1',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 400,
          headers: { 'content-type': 'application/problem+json', 'x-request-id': 'req-exp-1' },
        },
      ),
    );

    render(<NewsletterConfirmClient locale="ro" token={VALID_TOKEN} labels={roNews.confirm} />);

    await waitFor(() => {
      expect(screen.getByText(/Confirmation token has expired/i)).toBeInTheDocument();
    });
  });

  it('updates subscriber topic preferences via PATCH /api/v1/newsletter/preferences', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 9,
          email: 'turist@borsa.ro',
          locale: 'en',
          status: 'confirmed',
          consentSource: 'homepage_footer',
          consentGivenAt: '2026-12-01T10:00:00.000Z',
          confirmedAt: '2026-12-01T10:05:00.000Z',
          unsubscribedAt: null,
          preferences: [
            { topic: 'weekly_digest', enabled: true },
            { topic: 'events_weekend', enabled: true },
            { topic: 'conditions_alerts', enabled: true },
            { topic: 'local_deals', enabled: true },
          ],
          createdAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-30T20:00:00.000Z',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    render(
      <NewsletterPreferencesClient
        locale="ro"
        token={VALID_TOKEN}
        labels={{
          preferences: roNews.preferences,
          topics: roNews.topics,
          topicDescriptions: roNews.topicDescriptions,
          localeNames: { ro: 'Română', en: 'English', it: 'Italiano' },
        }}
      />,
    );

    fireEvent.change(screen.getByLabelText(roNews.preferences.localeLabel), {
      target: { value: 'en' },
    });
    fireEvent.click(screen.getByRole('button', { name: roNews.preferences.saveButton }));

    await waitFor(() => {
      expect(screen.getByText(roNews.preferences.savedTitle)).toBeInTheDocument();
    });
  });

  it('executes RFC 8058 POST unsubscribe and shows confirmation state', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'unsubscribed',
          message: 'You have been unsubscribed from the Borșa.ro newsletter.',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    render(
      <NewsletterUnsubscribeClient locale="ro" token={VALID_TOKEN} labels={roNews.unsubscribe} />,
    );

    fireEvent.click(screen.getByRole('button', { name: roNews.unsubscribe.confirmButton }));

    await waitFor(() => {
      expect(screen.getByText(roNews.unsubscribe.successTitle)).toBeInTheDocument();
    });
  });
});
