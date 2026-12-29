import { OAUTH_PROVIDER, USER_ROLE } from '@borsa/shared';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/features/auth/auth-provider';
import { ForgotPasswordForm } from '@/components/features/auth/forgot-password-form';
import { LoginForm } from '@/components/features/auth/login-form';
import { RegisterForm } from '@/components/features/auth/register-form';
import { getAuthDictionary } from '@/lib/i18n';

const replaceMock = vi.fn();
const refreshMock = vi.fn();
const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    refresh: refreshMock,
    push: pushMock,
  }),
}));

describe('Auth forms', () => {
  afterEach(() => {
    replaceMock.mockReset();
    refreshMock.mockReset();
    pushMock.mockReset();
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('submits valid login credentials, redirects safely, and stores zero tokens in Web Storage', async () => {
    const user = userEvent.setup();
    const dictionary = getAuthDictionary('ro');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          user: {
            id: 5,
            email: 'ana@borsa.ro',
            displayName: 'Ana Maria',
            role: USER_ROLE.MEMBER,
            status: 'active',
            emailVerifiedAt: null,
            lastLoginAt: null,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    render(
      <AuthProvider initialUser={null}>
        <LoginForm
          locale="ro"
          dictionary={dictionary}
          nextPath="/ro/account"
          oauthStatuses={{
            [OAUTH_PROVIDER.GOOGLE]: false,
            [OAUTH_PROVIDER.FACEBOOK]: false,
          }}
        />
      </AuthProvider>,
    );

    expect(screen.getByText(dictionary.common.oauthUnavailableNote)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Adresă de email/i), 'ana@borsa.ro');
    await user.type(screen.getByLabelText(/Parolă/i), 'parola-foarte-sigura');
    await user.click(screen.getByRole('button', { name: dictionary.login.submitCta }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/ro/account');
    });

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('renders RFC 9457 error banner with request ID and retry-after on 429 rate limit', async () => {
    const user = userEvent.setup();
    const dictionary = getAuthDictionary('en');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/too-many-requests',
          title: 'Too Many Requests',
          status: 429,
          detail: 'Rate limit exceeded',
          instance: '/api/auth/login',
          requestId: 'req-429-test',
          timestamp: '2026-01-01T00:00:00.000Z',
        }),
        {
          status: 429,
          headers: {
            'content-type': 'application/problem+json',
            'retry-after': '45',
          },
        },
      ),
    );

    render(
      <AuthProvider initialUser={null}>
        <LoginForm
          locale="en"
          dictionary={dictionary}
          oauthStatuses={{
            [OAUTH_PROVIDER.GOOGLE]: false,
            [OAUTH_PROVIDER.FACEBOOK]: false,
          }}
        />
      </AuthProvider>,
    );

    await user.type(screen.getByLabelText(/Email address/i), 'ana@borsa.ro');
    await user.type(screen.getByLabelText(/Password/i, { selector: 'input' }), 'wrong-password');
    await user.click(screen.getByRole('button', { name: dictionary.login.submitCta }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('45');
    expect(alert).toHaveTextContent('req-429-test');
  });

  it('shows inline validation error on RegisterForm when password is shorter than 10 chars', async () => {
    const user = userEvent.setup();
    const dictionary = getAuthDictionary('en');

    render(
      <AuthProvider initialUser={null}>
        <RegisterForm locale="en" dictionary={dictionary} />
      </AuthProvider>,
    );

    await user.type(screen.getByLabelText(/Display name/i), 'Andrei');
    await user.type(screen.getByLabelText(/Email address/i), 'andrei@borsa.ro');
    await user.type(screen.getByLabelText(/Password/i, { selector: 'input' }), 'short');
    await user.click(screen.getByRole('button', { name: dictionary.register.submitCta }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('shows enumeration-safe confirmation on ForgotPasswordForm', async () => {
    const user = userEvent.setup();
    const dictionary = getAuthDictionary('ro');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ accepted: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    render(<ForgotPasswordForm locale="ro" dictionary={dictionary} />);

    await user.type(screen.getByLabelText(/Adresă de email/i), 'cineva@borsa.ro');
    await user.click(screen.getByRole('button', { name: dictionary.forgotPassword.submitCta }));

    expect(await screen.findByText(dictionary.forgotPassword.successTitle)).toBeInTheDocument();
  });

  it('toggles password visibility on LoginForm with localized accessible labels', async () => {
    const user = userEvent.setup();
    const dictionary = getAuthDictionary('ro');

    render(
      <AuthProvider initialUser={null}>
        <LoginForm
          locale="ro"
          dictionary={dictionary}
          oauthStatuses={{
            [OAUTH_PROVIDER.GOOGLE]: false,
            [OAUTH_PROVIDER.FACEBOOK]: false,
          }}
        />
      </AuthProvider>,
    );

    const passwordInput = screen.getByLabelText(/Parolă/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const showButton = screen.getByRole('button', {
      name: dictionary.common.showPasswordLabel,
    });
    expect(showButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(showButton);
    expect(passwordInput).toHaveAttribute('type', 'text');

    const hideButton = screen.getByRole('button', {
      name: dictionary.common.hidePasswordLabel,
    });
    expect(hideButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(hideButton);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
