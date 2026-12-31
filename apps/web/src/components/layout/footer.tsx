import { Mountain } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { NewsletterSignupWidget } from '@/components/features/newsletter';
import { Container } from '@/components/ui/container';
import { getNewsletterDictionary } from '@/lib/i18n';
import type { ContentLocale } from '@/lib/i18n/config';
import type { ShellDictionary } from '@/lib/i18n/get-dictionary';

export interface FooterProps {
  locale: ContentLocale;
  dictionary: ShellDictionary;
}

export function Footer({ locale, dictionary }: Readonly<FooterProps>): ReactNode {
  const newsletterDictionary = getNewsletterDictionary(locale);

  return (
    <footer
      id="footer-newsletter"
      className="border-t border-white/10 bg-[var(--bg-surface)]/50 pb-24 pt-12 md:pb-12"
    >
      <Container>
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link
              href={`/${locale}`}
              className="inline-flex items-center gap-2.5 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] rounded-xl"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/15 text-[var(--accent-alpine)]">
                <Mountain className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold tracking-[0.14em]">
                {dictionary.brand.name}
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              {dictionary.footer.description}
            </p>
            <p className="mt-3 text-xs font-medium text-sky-300/80">{dictionary.brand.region}</p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {dictionary.footer.sections.explore}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href={`/${locale}/conditii`} className="hover:text-primary transition-colors">
                  {dictionary.nav.conditions}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/ghid`} className="hover:text-primary transition-colors">
                  {dictionary.nav.guides}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/firme`} className="hover:text-primary transition-colors">
                  {dictionary.nav.directory}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/comunitate`}
                  className="hover:text-primary transition-colors"
                >
                  {dictionary.nav.community}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/evenimente`}
                  className="hover:text-primary transition-colors"
                >
                  {dictionary.nav.events}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5">
            <NewsletterSignupWidget
              locale={locale}
              labels={{
                signup: newsletterDictionary.signup,
                topics: newsletterDictionary.topics,
              }}
            />
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{dictionary.footer.rights}</p>
          <p className="tabular-nums">Borșa · 47.6553° N, 24.6632° E</p>
        </div>
      </Container>
    </footer>
  );
}
