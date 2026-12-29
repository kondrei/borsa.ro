import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Container } from '@/components/ui/container';
import type { ContentLocale } from '@/lib/i18n/config';

export interface AuthShellProps {
  locale: ContentLocale;
  title: string;
  subtitle: string;
  backLabel: string;
  backHref?: string | undefined;
  heroImageSrc?: string | undefined;
  children: ReactNode;
}

export function AuthShell({
  locale,
  title,
  subtitle,
  backLabel,
  backHref,
  heroImageSrc = PAGE_HERO_IMAGES.twilight,
  children,
}: Readonly<AuthShellProps>): ReactNode {
  return (
    <PageHero variant="backdrop" height="lg" imageSrc={heroImageSrc}>
      <Container size="narrow">
        <div className="mx-auto w-full max-w-md">
          <Link
            href={backHref ?? `/${locale}`}
            className="mb-6 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 sm:p-8 shadow-2xl shadow-black/60 backdrop-blur-xl">
            <header className="mb-6 space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary">
                {title}
              </h1>
              <p className="text-sm leading-relaxed text-secondary">{subtitle}</p>
            </header>

            {children}
          </div>
        </div>
      </Container>
    </PageHero>
  );
}
