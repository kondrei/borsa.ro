import { USER_ROLE } from '@borsa/shared';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/features/auth/auth-provider';
import { Header, MobileNavDrawer, MobileTabBar } from '@/components/layout';
import { HeaderAuthControl } from '@/components/layout/header-auth-control';
import { getDictionary } from '@/lib/i18n';

vi.mock('next/navigation', () => ({
  usePathname: () => '/ro',
  useRouter: () => ({
    replace: vi.fn(),
    refresh: vi.fn(),
    push: vi.fn(),
  }),
}));

describe('Production hardening: narrowed client props, deduplicated header, and client auth hydration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('renders MobileTabBar and MobileNavDrawer using only narrowed label props', () => {
    const dict = getDictionary('ro');

    const { container: tabContainer } = render(
      <MobileTabBar
        locale="ro"
        labels={{
          home: dict.mobileTabs.home,
          search: dict.mobileTabs.search,
          post: dict.mobileTabs.post,
          events: dict.mobileTabs.events,
          account: dict.mobileTabs.account,
          navLabel: dict.mobileTabs.label,
        }}
      />,
    );

    expect(tabContainer.querySelector('nav')).toHaveAttribute('aria-label', dict.mobileTabs.label);
    expect(screen.getByText('Căutare')).toBeInTheDocument();

    render(
      <AuthProvider initialUser={null}>
        <MobileNavDrawer
          locale="ro"
          labels={{
            brandName: dict.brand.name,
            primaryNavigation: dict.nav.primaryNavigation,
            openMenu: dict.nav.openMenu,
            closeMenu: dict.nav.closeMenu,
            localeSwitcherLabel: dict.localeSwitcher.label,
            localeNames: dict.localeSwitcher.names,
            signIn: dict.nav.signIn,
            addListingCta: dict.nav.addListingCta,
          }}
          items={[{ id: 'conditions', label: dict.nav.conditions, href: '/ro/conditii' }]}
        />
      </AuthProvider>,
    );

    expect(screen.getByRole('button', { name: dict.nav.openMenu })).toBeInTheDocument();
  });

  it('renders a single responsive search control and localized Romanian label in Header', () => {
    const roDict = getDictionary('ro');
    render(
      <AuthProvider initialUser={null}>
        <Header locale="ro" dictionary={roDict} />
      </AuthProvider>,
    );

    const searchControls = screen.getAllByRole('search');
    expect(searchControls).toHaveLength(1);
    expect(searchControls[0]).toHaveAttribute('aria-label', 'Căutare');
    expect(screen.getByText('Căutare')).toBeInTheDocument();
  });

  it('hydrates AuthProvider client-side via /api/auth/me with fixed-size zero-CLS skeleton and zero Web Storage', async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(fetchPromise);

    render(
      <AuthProvider>
        <HeaderAuthControl locale="ro" signInLabel="Autentificare" accountLabel="Contul meu" />
      </AuthProvider>,
    );

    // During hydration, fixed-width skeleton slot is rendered to prevent CLS
    const skeleton = screen.getByTestId('header-auth-skeleton');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton.className).toContain('w-[8.5rem]');

    // Resolve /api/auth/me with an authenticated user
    resolveFetch?.(
      new Response(
        JSON.stringify({
          user: {
            id: 12,
            email: 'maria@borsa.ro',
            displayName: 'Maria',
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

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Contul meu' })).toHaveTextContent('Maria');
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin', cache: 'no-store' }),
    );
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('transitions HeaderAuthControl cleanly from hydrating skeleton to guest link on 401', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'Not authenticated',
          instance: '/api/auth/me',
          requestId: 'req-401',
          timestamp: '2026-01-01T00:00:00.000Z',
        }),
        { status: 401, headers: { 'content-type': 'application/problem+json' } },
      ),
    );

    render(
      <AuthProvider>
        <HeaderAuthControl locale="ro" signInLabel="Autentificare" accountLabel="Contul meu" />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Autentificare' })).toHaveAttribute(
        'href',
        '/ro/auth/login',
      );
    });
  });
});
