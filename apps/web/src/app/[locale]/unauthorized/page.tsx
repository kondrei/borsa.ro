import { ShieldAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container, buttonClassName } from '@/components/ui';
import { getServerSession } from '@/lib/auth/server-session';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface UnauthorizedPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dictionary = getAuthDictionary(locale);
  return {
    title: dictionary.unauthorized.title,
    description: dictionary.unauthorized.description,
  };
}

export default async function UnauthorizedPage({
  params,
}: Readonly<UnauthorizedPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const [dictionary, user] = await Promise.all([
    Promise.resolve(getAuthDictionary(locale)),
    getServerSession(),
  ]);

  return (
    <PageHero variant="backdrop" height="md" imageSrc={PAGE_HERO_IMAGES.twilight}>
      <Container size="narrow">
        <div className="mx-auto max-w-lg rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-7 sm:p-9 text-center shadow-2xl shadow-black/60 backdrop-blur-xl">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--status-closed)]/30 bg-red-950/50 text-[var(--status-closed)]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>

          <Badge variant="closed" className="mb-4">
            {dictionary.unauthorized.badge}
          </Badge>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary">
            {dictionary.unauthorized.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-secondary">
            {dictionary.unauthorized.description}
          </p>

          {user ? (
            <p className="mt-4 text-xs text-muted">
              {dictionary.unauthorized.currentRoleLabel}:{' '}
              <span className="font-semibold text-primary">{dictionary.roles[user.role]}</span>
            </p>
          ) : null}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={`/${locale}/account`} className={buttonClassName('primary', 'md')}>
              {dictionary.unauthorized.goAccountCta}
            </Link>
            <Link href={`/${locale}`} className={buttonClassName('outline', 'md')}>
              {dictionary.unauthorized.goHomeCta}
            </Link>
          </div>
        </div>
      </Container>
    </PageHero>
  );
}
