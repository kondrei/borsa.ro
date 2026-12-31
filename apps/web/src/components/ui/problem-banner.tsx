import { AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ApiProblemError } from '@/lib/api';
import { cn } from '@/lib/utils/cn';

export interface ProblemBannerProps {
  error: ApiProblemError | null;
  fallbackMessage?: string | undefined;
  requestIdLabel: string;
  rateLimitPrefix?: string | undefined;
  rateLimitSecondsSuffix?: string | undefined;
  className?: string | undefined;
}

export function ProblemBanner({
  error,
  fallbackMessage,
  requestIdLabel,
  rateLimitPrefix = 'Prea multe cereri. Reîncearcă în',
  rateLimitSecondsSuffix = 's.',
  className,
}: Readonly<ProblemBannerProps>): ReactNode {
  if (!error) {
    return null;
  }

  const message =
    error.isRateLimited() && error.retryAfterSeconds !== undefined
      ? `${rateLimitPrefix} ${error.retryAfterSeconds} ${rateLimitSecondsSuffix}`
      : error.detail || fallbackMessage || error.title;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'rounded-xl border border-[var(--status-closed)]/40 bg-red-950/45 p-3.5 text-sm text-red-100',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-closed)]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="font-medium leading-snug text-red-100">{message}</p>
          {error.errors && error.errors.length > 0 ? (
            <ul className="list-disc space-y-0.5 pl-4 text-xs text-red-200/90">
              {error.errors.map((item, idx) => (
                <li key={`${item.field ?? 'field'}-${idx}`}>
                  {item.field ? <span className="font-semibold">{item.field}: </span> : null}
                  {item.message}
                </li>
              ))}
            </ul>
          ) : null}
          {error.requestId ? (
            <p className="font-mono text-[11px] text-red-200/75">
              {requestIdLabel}: {error.requestId}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export type StatusBannerVariant = 'info' | 'success' | 'warn' | 'error';

export interface StatusBannerProps {
  variant: StatusBannerVariant;
  title?: string | undefined;
  message: string;
  className?: string | undefined;
}

const STATUS_BANNER_CLASSES: Record<StatusBannerVariant, string> = {
  info: 'border-sky-400/35 bg-sky-950/40 text-sky-100',
  success: 'border-emerald-400/35 bg-emerald-950/40 text-emerald-100',
  warn: 'border-amber-400/35 bg-amber-950/40 text-amber-100',
  error: 'border-[var(--status-closed)]/40 bg-red-950/45 text-red-100',
};

export function StatusBanner({
  variant,
  title,
  message,
  className,
}: Readonly<StatusBannerProps>): ReactNode {
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warn'
        ? ShieldAlert
        : variant === 'error'
          ? AlertCircle
          : Info;

  const iconColor =
    variant === 'success'
      ? 'text-[var(--status-open)]'
      : variant === 'warn'
        ? 'text-[var(--status-warn)]'
        : variant === 'error'
          ? 'text-[var(--status-closed)]'
          : 'text-[var(--accent-alpine)]';

  return (
    <div
      role={variant === 'error' || variant === 'warn' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'flex items-start gap-2.5 rounded-xl border p-3.5 text-sm',
        STATUS_BANNER_CLASSES[variant],
        className,
      )}
    >
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', iconColor)} aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-semibold leading-snug">{title}</p> : null}
        <p className="leading-relaxed opacity-95">{message}</p>
      </div>
    </div>
  );
}
