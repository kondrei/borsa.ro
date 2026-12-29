import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/cn';
import type { VisualConditionStatus } from './format-condition';

export interface ConditionStatusDotProps {
  status: VisualConditionStatus;
  size?: 'sm' | 'md' | undefined;
}

const DOT_STYLES: Record<VisualConditionStatus, { bg: string; glow: string; ring: string }> = {
  open: {
    bg: 'bg-[var(--status-open)]',
    glow: 'status-glow-open',
    ring: 'border-emerald-400/25 bg-emerald-500/15',
  },
  caution: {
    bg: 'bg-[var(--status-warn)]',
    glow: 'status-glow-warn',
    ring: 'border-amber-400/30 bg-amber-500/15',
  },
  closed: {
    bg: 'bg-[var(--status-closed)]',
    glow: 'status-glow-closed',
    ring: 'border-red-400/30 bg-red-500/15',
  },
};

export const STATUS_TEXT_CLASS: Record<VisualConditionStatus, string> = {
  open: 'text-[var(--status-open)]',
  caution: 'text-[var(--status-warn)]',
  closed: 'text-[var(--status-closed)]',
};

export function ConditionStatusDot({
  status,
  size = 'md',
}: Readonly<ConditionStatusDotProps>): ReactNode {
  const palette = DOT_STYLES[status];

  return (
    <span
      aria-hidden="true"
      data-testid={`condition-status-dot-${status}`}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border',
        palette.ring,
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
      )}
    >
      <span
        className={cn(
          'rounded-full motion-safe:animate-pulse',
          palette.bg,
          palette.glow,
          size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3',
        )}
      />
    </span>
  );
}

export interface StaleConditionBadgeProps {
  label: string;
  className?: string | undefined;
}

export function StaleConditionBadge({
  label,
  className,
}: Readonly<StaleConditionBadgeProps>): ReactNode {
  return (
    <Badge
      variant="warn"
      dot
      className={cn('shrink-0 text-[10px] uppercase tracking-wide', className)}
    >
      {label}
    </Badge>
  );
}
