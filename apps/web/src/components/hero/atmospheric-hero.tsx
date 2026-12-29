import { Camera } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import {
  selectHeroForScreen,
  type AtmosphericContext,
  type HeroAsset,
  type HeroScreenKey,
  type ScrimStrength,
} from '@/lib/atmosphere';
import type { ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export type AtmosphericHeroHeight = 'home' | 'banner' | 'compact';

export interface AtmosphericHeroProps {
  screenKey: HeroScreenKey;
  atmosphere: AtmosphericContext;
  locale: ContentLocale;
  title: string;
  subtitle?: string | undefined;
  eyebrow?: string | undefined;
  metaSlot?: ReactNode;
  actions?: ReactNode;
  bottomSlot?: ReactNode;
  height?: AtmosphericHeroHeight | undefined;
  priority?: boolean | undefined;
  coverImageUrl?: string | undefined;
  coverImageAlt?: string | undefined;
  heroOverride?: HeroAsset | undefined;
  photoCreditPrefix?: string | undefined;
  devOverrideLabel?: string | undefined;
  className?: string | undefined;
}

const HEIGHT_CLASSES: Record<AtmosphericHeroHeight, string> = {
  home: 'min-h-[480px] sm:min-h-[560px] lg:min-h-[620px]',
  banner: 'min-h-[320px] sm:min-h-[380px] lg:min-h-[440px]',
  compact: 'min-h-[260px] sm:min-h-[310px] lg:min-h-[350px]',
};

const BOTTOM_SCRIM_CLASS: Record<ScrimStrength, string> = {
  light: 'alpine-scrim-bottom-light',
  medium: 'alpine-scrim-bottom-medium',
  strong: 'alpine-scrim-bottom-strong',
};

const LEFT_SCRIM_CLASS: Record<ScrimStrength, string> = {
  light: 'alpine-scrim-left-light',
  medium: 'alpine-scrim-left-medium',
  strong: 'alpine-scrim-left-strong',
};

export function AtmosphericHero({
  screenKey,
  atmosphere,
  locale,
  title,
  subtitle,
  eyebrow,
  metaSlot,
  actions,
  bottomSlot,
  height = 'banner',
  priority = true,
  coverImageUrl,
  coverImageAlt,
  heroOverride,
  photoCreditPrefix = 'Foto',
  devOverrideLabel,
  className,
}: Readonly<AtmosphericHeroProps>): ReactNode {
  const selectedHero = heroOverride ?? selectHeroForScreen(screenKey, atmosphere);
  const hasCustomCover = typeof coverImageUrl === 'string' && coverImageUrl.trim().length > 0;

  const imageSrc = hasCustomCover ? coverImageUrl : selectedHero.src;
  const imageAlt = hasCustomCover ? (coverImageAlt ?? title) : selectedHero.alt[locale];
  const objectPosition = hasCustomCover ? '50% 45%' : selectedHero.focalPoint;
  const scrimStrength: ScrimStrength = hasCustomCover ? 'medium' : selectedHero.scrimStrength;

  const credit = hasCustomCover ? undefined : selectedHero.credit;
  const showCredit =
    credit !== undefined &&
    credit.isAiPlaceholder !== true &&
    typeof credit.photographerName === 'string' &&
    credit.photographerName.trim().length > 0;

  const isHome = height === 'home';

  return (
    <section
      data-hero-id={hasCustomCover ? 'custom-cover' : selectedHero.id}
      data-screen-key={screenKey}
      data-scrim-strength={scrimStrength}
      data-atmosphere={`${atmosphere.weather}-${atmosphere.timeOfDay}-${atmosphere.season}`}
      className={cn(
        'relative isolate -mt-16 flex flex-col justify-end overflow-hidden',
        HEIGHT_CLASSES[height],
        className,
      )}
    >
      <Image
        src={imageSrc}
        alt={imageAlt}
        fill
        priority={priority}
        sizes="100vw"
        style={{ objectPosition }}
        className="object-cover"
      />

      {/* Top header blend + adaptive dual Dark-Mode Mountain Cinema readability scrims */}
      <div aria-hidden="true" className="alpine-scrim-top absolute inset-0" />
      <div
        aria-hidden="true"
        data-testid="hero-scrim-bottom"
        className={cn('absolute inset-0', BOTTOM_SCRIM_CLASS[scrimStrength])}
      />
      <div
        aria-hidden="true"
        data-testid="hero-scrim-left"
        className={cn('absolute inset-0', LEFT_SCRIM_CLASS[scrimStrength])}
      />

      {atmosphere.isOverride && devOverrideLabel ? (
        <div className="absolute right-4 top-20 z-20 sm:right-6">
          <Badge variant="warn">
            {devOverrideLabel}: {atmosphere.weather} · {atmosphere.timeOfDay} · {atmosphere.season}
          </Badge>
        </div>
      ) : null}

      <Container
        className={cn(
          'relative z-10',
          isHome
            ? 'pb-6 pt-28 sm:pb-8 sm:pt-36 lg:pb-10 lg:pt-44'
            : 'pb-8 pt-24 sm:pb-10 sm:pt-28 lg:pb-12 lg:pt-32',
        )}
      >
        <div className="max-w-3xl">
          {eyebrow ? (
            <Badge variant="alpine" dot className="mb-3 sm:mb-4">
              {eyebrow}
            </Badge>
          ) : null}

          <h1
            className={cn(
              'font-display font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(9,14,22,0.55)]',
              isHome
                ? 'text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[1.05]'
                : 'text-[clamp(1.875rem,4.4vw,3.5rem)] leading-[1.08]',
            )}
          >
            {title}
          </h1>

          {subtitle ? (
            <p
              className={cn(
                'mt-2.5 max-w-2xl leading-snug text-slate-100 drop-shadow-[0_1px_10px_rgba(9,14,22,0.6)]',
                isHome
                  ? 'text-[clamp(1.125rem,2vw,1.625rem)] font-medium'
                  : 'text-sm sm:text-base lg:text-lg leading-relaxed',
              )}
            >
              {subtitle}
            </p>
          ) : null}

          {metaSlot ? <div className="mt-4">{metaSlot}</div> : null}

          {actions ? <div className="mt-5 flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>

        {bottomSlot ? (
          <div className={cn(isHome ? 'mt-10 sm:mt-14 lg:mt-16' : 'mt-6 sm:mt-8')}>
            {bottomSlot}
          </div>
        ) : null}
      </Container>

      {showCredit && credit?.photographerName ? (
        <div
          data-testid="hero-photo-credit"
          className="absolute bottom-3 right-3 z-20 sm:bottom-4 sm:right-5"
        >
          {credit.portfolioUrl ? (
            <a
              href={credit.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="alpine-glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
            >
              <Camera className="h-3 w-3 shrink-0 text-sky-300" aria-hidden="true" />
              <span>
                {photoCreditPrefix}: {credit.photographerName}
                {credit.locationLabel ? ` · ${credit.locationLabel}` : ''}
              </span>
            </a>
          ) : (
            <span className="alpine-glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-secondary">
              <Camera className="h-3 w-3 shrink-0 text-sky-300" aria-hidden="true" />
              <span>
                {photoCreditPrefix}: {credit.photographerName}
                {credit.locationLabel ? ` · ${credit.locationLabel}` : ''}
              </span>
            </span>
          )}
        </div>
      ) : null}
    </section>
  );
}
