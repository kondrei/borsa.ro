import type { AuthUserResponse } from '@borsa/shared';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container, buttonClassName } from '@/components/ui';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';

export interface RoleDashboardScaffoldProps {
  locale: ContentLocale;
  dictionary: AuthDictionary;
  user: AuthUserResponse;
  title: string;
  heroImageSrc?: string | undefined;
}

export function RoleDashboardScaffold({
  locale,
  dictionary,
  user,
  title,
  heroImageSrc = PAGE_HERO_IMAGES.trails,
}: Readonly<RoleDashboardScaffoldProps>): ReactNode {
  return (
    <PageHero variant="backdrop" height="md" imageSrc={heroImageSrc}>
      <Container size="narrow">
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-7 sm:p-9 shadow-2xl shadow-black/55 backdrop-blur-xl space-y-5">
          <Badge variant="open" dot>
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {dictionary.dashboardScaffold.badge}
          </Badge>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary">
            {title}
          </h1>

          <p className="text-sm leading-relaxed text-secondary">
            {dictionary.dashboardScaffold.description}
          </p>

          <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-4 text-sm">
            <span className="text-muted">{dictionary.dashboardScaffold.signedInAs}: </span>
            <span className="font-semibold text-primary">{user.displayName}</span>{' '}
            <span className="text-secondary">({user.email})</span>{' '}
            <Badge variant="alpine" className="ml-1">
              {dictionary.roles[user.role]}
            </Badge>
          </div>

          <div>
            <Link href={`/${locale}/account`} className={buttonClassName('outline', 'md')}>
              {dictionary.dashboardScaffold.backToAccount}
            </Link>
          </div>
        </div>
      </Container>
    </PageHero>
  );
}
