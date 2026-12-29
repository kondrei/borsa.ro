import { Languages } from 'lucide-react';
import type { ReactNode } from 'react';
import { GlassPanel } from '@/components/ui/glass-panel';
import type { ShellDictionary } from '@/lib/i18n';

export interface FallbackLocaleBannerProps {
  dictionary: ShellDictionary;
}

export function FallbackLocaleBanner({
  dictionary,
}: Readonly<FallbackLocaleBannerProps>): ReactNode {
  return (
    <GlassPanel
      padding="sm"
      role="status"
      data-testid="fallback-locale-banner"
      className="mb-6 flex items-start gap-3 border-sky-400/25 bg-sky-950/35"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/15 text-[var(--accent-alpine)]"
      >
        <Languages className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-semibold text-primary">
          {dictionary.content.fallbackLocaleBannerTitle}
        </p>
        <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-secondary">
          {dictionary.content.fallbackLocaleBannerDetail}
        </p>
      </div>
    </GlassPanel>
  );
}
