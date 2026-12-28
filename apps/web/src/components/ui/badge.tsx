import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type BadgeVariant = 'neutral' | 'alpine' | 'open' | 'warn' | 'closed' | 'warm';

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> {
  variant?: BadgeVariant | undefined;
  dot?: boolean | undefined;
  pulse?: boolean | undefined;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-white/10 text-secondary border-white/15',
  alpine: 'bg-sky-400/15 text-sky-200 border-sky-400/30',
  open: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
  warn: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
  closed: 'bg-red-500/15 text-red-200 border-red-400/30',
  warm: 'bg-amber-400/15 text-amber-200 border-amber-300/30',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-300',
  alpine: 'bg-[var(--accent-alpine)]',
  open: 'bg-[var(--status-open)] status-glow-open',
  warn: 'bg-[var(--status-warn)] status-glow-warn',
  closed: 'bg-[var(--status-closed)] status-glow-closed',
  warm: 'bg-[var(--accent-warm)]',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  pulse = false,
  className,
  children,
  ...props
}: Readonly<BadgeProps>): ReactNode {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide backdrop-blur-sm',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn(
            'h-2 w-2 rounded-full',
            DOT_CLASSES[variant],
            pulse ? 'motion-safe:animate-pulse' : undefined,
          )}
        />
      ) : null}
      {children}
    </span>
  );
}
