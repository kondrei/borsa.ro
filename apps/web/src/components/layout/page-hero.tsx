import Image from 'next/image';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { cn } from '@/lib/utils/cn';

export const PAGE_HERO_IMAGES = {
  twilight: '/images/hero-borsa-twilight.jpg',
  trails: '/images/card-pietrosul-trails.jpg',
  slopes: '/images/card-complex-borsa.jpg',
  chalets: '/images/card-cazare-pensiuni.jpg',
  community: '/images/card-community-events.jpg',
} as const;

export type PageHeroImageKey = keyof typeof PAGE_HERO_IMAGES;

export type PageHeroVariant = 'backdrop' | 'banner';

export type PageHeroHeight = 'sm' | 'md' | 'lg';

export interface PageHeroProps {
  /** Hero image path (defaults to the Borșa twilight panorama). */
  imageSrc?: string | undefined;
  /** Optional descriptive alt text; defaults to decorative empty alt for atmospheric backdrops. */
  imageAlt?: string | undefined;
  /**
   * - `backdrop`: Full-bleed atmospheric top-bleed hero image that dissolves seamlessly
   *   into `--bg-canvas` behind centered cards, auth flows, account pages, and dashboards.
   * - `banner`: Compact full-bleed header banner with display title/subtitle that melts
   *   into `--bg-canvas` above inner-page listings, articles, and directories.
   */
  variant?: PageHeroVariant | undefined;
  /** Controls the vertical height of the blended hero photography zone. */
  height?: PageHeroHeight | undefined;
  /** Optional eyebrow badge (used in `banner` variant). */
  eyebrow?: string | undefined;
  /** Display heading (used in `banner` variant). */
  title?: string | undefined;
  /** Supporting subtitle (used in `banner` variant). */
  subtitle?: string | undefined;
  /** Optional action buttons or links (used in `banner` variant). */
  actions?: ReactNode;
  /** Optional floating slot (e.g. filters or glass bar) anchored to the bottom of `banner`. */
  bottomSlot?: ReactNode;
  /** Foreground page content rendered cleanly over/below the blended hero. */
  children?: ReactNode;
  className?: string | undefined;
}

const BACKDROP_HEIGHT_CLASSES: Record<PageHeroHeight, string> = {
  sm: 'h-[320px] sm:h-[380px] lg:h-[420px]',
  md: 'h-[400px] sm:h-[480px] lg:h-[540px]',
  lg: 'h-[480px] sm:h-[560px] lg:h-[640px]',
};

const BANNER_HEIGHT_CLASSES: Record<PageHeroHeight, string> = {
  sm: 'min-h-[260px] sm:min-h-[300px] lg:min-h-[340px]',
  md: 'min-h-[320px] sm:min-h-[380px] lg:min-h-[420px]',
  lg: 'min-h-[400px] sm:min-h-[460px] lg:min-h-[520px]',
};

export function PageHero({
  imageSrc = PAGE_HERO_IMAGES.twilight,
  imageAlt = '',
  variant = 'backdrop',
  height = 'md',
  eyebrow,
  title,
  subtitle,
  actions,
  bottomSlot,
  children,
  className,
}: Readonly<PageHeroProps>): ReactNode {
  const resolvedSrc = imageSrc.trim().length > 0 ? imageSrc : PAGE_HERO_IMAGES.twilight;

  if (variant === 'banner') {
    return (
      <div className={cn('relative isolate', className)}>
        <section
          className={cn(
            'relative isolate -mt-16 flex flex-col justify-end overflow-hidden',
            BANNER_HEIGHT_CLASSES[height],
          )}
        >
          <div aria-hidden={imageAlt.length === 0 ? true : undefined} className="absolute inset-0">
            <Image
              src={resolvedSrc}
              alt={imageAlt}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>

          <div aria-hidden="true" className="alpine-scrim-top absolute inset-0" />
          <div aria-hidden="true" className="alpine-scrim-bottom absolute inset-0" />
          <div aria-hidden="true" className="alpine-scrim-left absolute inset-0" />

          <Container className="relative z-10 pb-6 pt-24 sm:pb-8 sm:pt-28 lg:pb-10 lg:pt-32">
            {eyebrow || title || subtitle || actions ? (
              <div className="max-w-3xl">
                {eyebrow ? (
                  <Badge variant="alpine" dot className="mb-3">
                    {eyebrow}
                  </Badge>
                ) : null}

                {title ? (
                  <h1 className="font-display text-[clamp(1.875rem,4.2vw,3.25rem)] font-bold leading-[1.08] tracking-tight text-white">
                    {title}
                  </h1>
                ) : null}

                {subtitle ? (
                  <p className="mt-2 max-w-2xl text-sm sm:text-base lg:text-lg leading-relaxed text-slate-200/90">
                    {subtitle}
                  </p>
                ) : null}

                {actions ? (
                  <div className="mt-5 flex flex-wrap items-center gap-3">{actions}</div>
                ) : null}
              </div>
            ) : null}

            {bottomSlot ? <div className="mt-6 sm:mt-8">{bottomSlot}</div> : null}
          </Container>
        </section>

        {children ? <div className="relative z-10">{children}</div> : null}
      </div>
    );
  }

  return (
    <section
      className={cn(
        'relative isolate -mt-16 overflow-hidden pt-24 sm:pt-28 lg:pt-32 pb-28 md:pb-20',
        className,
      )}
    >
      {/* Full-bleed alpine hero photograph that dissolves smoothly into --bg-canvas */}
      <div
        aria-hidden="true"
        data-testid="page-hero-backdrop"
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 overflow-hidden select-none',
          BACKDROP_HEIGHT_CLASSES[height],
        )}
      >
        <Image
          src={resolvedSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-75"
        />
        <div className="alpine-scrim-top absolute inset-0" />
        <div className="alpine-scrim-backdrop absolute inset-0" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.12),transparent_68%)]" />
      </div>

      <div className="relative z-10">{children}</div>
    </section>
  );
}
