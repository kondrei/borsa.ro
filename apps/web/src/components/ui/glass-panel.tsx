import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type GlassPanelPadding = 'none' | 'sm' | 'md' | 'lg';

export interface GlassPanelProps extends ComponentPropsWithoutRef<'div'> {
  padding?: GlassPanelPadding | undefined;
  interactive?: boolean | undefined;
  children: ReactNode;
}

const PADDING_CLASSES: Record<GlassPanelPadding, string> = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
};

export function GlassPanel({
  padding = 'md',
  interactive = false,
  className,
  children,
  ...props
}: Readonly<GlassPanelProps>): ReactNode {
  return (
    <div
      className={cn(
        'alpine-glass rounded-2xl text-primary shadow-2xl shadow-black/30',
        PADDING_CLASSES[padding],
        interactive
          ? 'transition-colors duration-200 hover:bg-slate-900/75 hover:border-white/20'
          : undefined,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
