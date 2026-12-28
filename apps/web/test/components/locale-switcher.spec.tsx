import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildLocalePath, LocaleSwitcher } from '@/components/layout/locale-switcher';
import { LOCALE_COOKIE_NAME, getDictionary } from '@/lib/i18n';

vi.mock('next/navigation', () => ({
  usePathname: () => '/ro/directory',
}));

describe('LocaleSwitcher', () => {
  it('swaps the leading locale segment cleanly in buildLocalePath', () => {
    expect(buildLocalePath('/ro', 'en')).toBe('/en');
    expect(buildLocalePath('/ro/directory/pensiune', 'it')).toBe('/it/directory/pensiune');
    expect(buildLocalePath('/', 'en')).toBe('/en');
    expect(buildLocalePath('/articles', 'it')).toBe('/it/articles');
  });

  it('renders RO, EN, and IT links with active state, preserved route suffix, and persists preference on click', () => {
    const dictionary = getDictionary('ro');

    render(
      <LocaleSwitcher
        currentLocale="ro"
        ariaLabel={dictionary.localeSwitcher.label}
        localeNames={dictionary.localeSwitcher.names}
      />,
    );

    const roLink = screen.getByRole('link', { name: 'Română' });
    const enLink = screen.getByRole('link', { name: 'English' });
    const itLink = screen.getByRole('link', { name: 'Italiano' });

    expect(roLink).toHaveAttribute('aria-current', 'page');
    expect(roLink).toHaveAttribute('href', '/ro/directory');
    expect(enLink).not.toHaveAttribute('aria-current');
    expect(enLink).toHaveAttribute('href', '/en/directory');
    expect(itLink).toHaveAttribute('href', '/it/directory');

    fireEvent.click(enLink);
    expect(document.cookie).toContain(`${LOCALE_COOKIE_NAME}=en`);
  });
});
