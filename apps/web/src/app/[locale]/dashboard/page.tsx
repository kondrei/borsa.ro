import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { buttonClassName } from '@/components/ui';
import { getPrimaryDashboardPath } from '@/lib/auth/roles';
import { requireAuth } from '@/lib/auth/server-session';
import { isBillingEnabled } from '@/lib/config';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface DashboardPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function DashboardHubPage({
  params,
}: Readonly<DashboardPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAuth(locale, `/${locale}/dashboard`);
  const target = getPrimaryDashboardPath(locale, user.role, isBillingEnabled());

  if (target) {
    redirect(target);
  }

  const { shell } = getDashboardDictionary(locale);

  return (
    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-8 text-center backdrop-blur-xl space-y-4">
      <ShieldAlert className="mx-auto h-9 w-9 text-[var(--status-caution)]" aria-hidden="true" />
      <h1 className="font-display text-2xl font-bold text-primary">{shell.noAccessTitle}</h1>
      <p className="mx-auto max-w-lg text-sm leading-relaxed text-secondary">
        {shell.noAccessBody}
      </p>
      <div className="pt-2">
        <Link
          href={`/${locale}/account`}
          className={buttonClassName('primary', 'sm', 'inline-flex')}
        >
          {shell.backToAccountCta}
        </Link>
      </div>
    </div>
  );
}
