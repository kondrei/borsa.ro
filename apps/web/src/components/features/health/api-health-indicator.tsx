import { Activity, AlertTriangle, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { GlassPanel } from '@/components/ui/glass-panel';
import type { HealthCheckState } from '@/lib/api/health';
import type { ContentLocale } from '@/lib/i18n/config';
import type { ShellDictionary } from '@/lib/i18n/get-dictionary';

export interface ApiHealthIndicatorProps {
  health: HealthCheckState;
  locale: ContentLocale;
  dictionary: ShellDictionary;
}

const LOCALE_INTL_MAP: Record<ContentLocale, string> = {
  ro: 'ro-RO',
  en: 'en-GB',
  it: 'it-IT',
};

function formatCheckedAt(isoString: string, locale: ContentLocale): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat(LOCALE_INTL_MAP[locale], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Bucharest',
  }).format(date);
}

export function ApiHealthIndicator({
  health,
  locale,
  dictionary,
}: Readonly<ApiHealthIndicatorProps>): ReactNode {
  const statusConfig: Record<
    HealthCheckState['state'],
    {
      badgeVariant: BadgeVariant;
      badgeLabel: string;
      detail: string;
      icon: typeof Activity;
      pulse: boolean;
    }
  > = {
    ok: {
      badgeVariant: 'open',
      badgeLabel: dictionary.health.statusOk,
      detail: dictionary.health.detailOk,
      icon: Activity,
      pulse: true,
    },
    degraded: {
      badgeVariant: 'warn',
      badgeLabel: dictionary.health.statusDegraded,
      detail: health.state === 'degraded' ? health.detail : dictionary.health.detailDegraded,
      icon: AlertTriangle,
      pulse: false,
    },
    offline: {
      badgeVariant: 'closed',
      badgeLabel: dictionary.health.statusOffline,
      detail: dictionary.health.detailOffline,
      icon: WifiOff,
      pulse: false,
    },
  };

  const current = statusConfig[health.state];
  const Icon = current.icon;
  const formattedTime = formatCheckedAt(health.checkedAt, locale);

  return (
    <GlassPanel
      padding="sm"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900/70 text-[var(--accent-alpine)]">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            {dictionary.health.label}
          </span>
          <span className="font-mono text-[11px] text-muted">
            {dictionary.health.endpointLabel}
          </span>
          <Badge variant={current.badgeVariant} dot pulse={current.pulse}>
            {current.badgeLabel}
          </Badge>
        </div>

        <p className="w-full text-xs text-secondary sm:w-auto">{current.detail}</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-2 text-[11px] text-muted sm:border-t-0 sm:pt-0">
        <span className="tabular-nums">
          {dictionary.health.checkedAtLabel}:{' '}
          <strong className="font-medium text-secondary">{formattedTime}</strong>
        </span>
        <span className="truncate font-mono" title={health.requestId}>
          {dictionary.health.requestIdLabel}: {health.requestId.slice(0, 8)}
        </span>
      </div>
    </GlassPanel>
  );
}
