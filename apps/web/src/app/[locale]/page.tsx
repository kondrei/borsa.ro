import { Snowflake } from 'lucide-react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ApiHealthIndicator } from '@/components/features/health/api-health-indicator';
import { PhotoHero } from '@/components/layout';
import { Container, GlassPanel, PhotoCard } from '@/components/ui';
import { getHealth } from '@/lib/api';
import { getDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface HomePageProps {
  params: Promise<{ locale: string }>;
}

const HERO_IMAGE_SRC = '/images/hero-borsa-twilight.jpg';
const WEATHER_THUMB_SRC = '/images/weather-live-thumb.jpg';

export default async function HomePage({ params }: Readonly<HomePageProps>): Promise<ReactNode> {
  const { locale } = await params;

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const health = await getHealth();
  const { liveStrip, cards } = dictionary.home;

  const showcaseCards = [
    {
      key: 'trails',
      title: cards.trails.title,
      imageSrc: '/images/card-pietrosul-trails.jpg',
      imageAlt: cards.trails.alt,
      href: `/${locale}#showcase`,
    },
    {
      key: 'winterGuide',
      title: cards.winterGuide.title,
      imageSrc: '/images/card-complex-borsa.jpg',
      imageAlt: cards.winterGuide.alt,
      href: `/${locale}#showcase`,
    },
    {
      key: 'stays',
      title: cards.stays.title,
      imageSrc: '/images/card-cazare-pensiuni.jpg',
      imageAlt: cards.stays.alt,
      href: `/${locale}#showcase`,
    },
    {
      key: 'classifiedsEvents',
      title: cards.classifiedsEvents.title,
      imageSrc: '/images/card-community-events.jpg',
      imageAlt: cards.classifiedsEvents.alt,
      href: `/${locale}#showcase`,
    },
  ];

  return (
    <div className="pb-12">
      <PhotoHero
        title={dictionary.home.title}
        subtitle={dictionary.home.subtitle}
        imageSrc={HERO_IMAGE_SRC}
        imageAlt={dictionary.brand.region}
        bottomSlot={
          <div
            id="conditions"
            aria-label={dictionary.home.conditionsRegionLabel}
            className="scroll-mt-24"
          >
            {/* Desktop (3-col) & Tablet (2-col) floating glass strip */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3.5 lg:gap-4">
              <GlassPanel padding="sm" interactive className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-500/15"
                >
                  <span className="h-3 w-3 rounded-full bg-[var(--status-open)] status-glow-open motion-safe:animate-pulse" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold uppercase tracking-wide text-primary">
                    {liveStrip.prislop.title}{' '}
                    <span className="text-white/35" aria-hidden="true">
                      •
                    </span>{' '}
                    <span className="font-bold text-[var(--status-open)]">
                      {liveStrip.prislop.status}
                    </span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-secondary tabular-nums">
                    {liveStrip.prislop.metric}
                  </p>
                </div>
              </GlassPanel>

              <GlassPanel padding="sm" interactive className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
                >
                  <Snowflake className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold uppercase tracking-wide text-primary">
                    {liveStrip.slope.title}{' '}
                    <span className="text-white/35" aria-hidden="true">
                      •
                    </span>{' '}
                    <span className="font-bold text-[var(--status-open)]">
                      {liveStrip.slope.status}
                    </span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-secondary tabular-nums">
                    {liveStrip.slope.metric}
                  </p>
                </div>
              </GlassPanel>

              <GlassPanel
                padding="sm"
                interactive
                className="flex items-center gap-3.5 md:col-span-2 lg:col-span-1"
              >
                <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-slate-900">
                  <Image
                    src={WEATHER_THUMB_SRC}
                    alt={liveStrip.weather.title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold uppercase tracking-wide text-primary">
                    {liveStrip.weather.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-secondary tabular-nums">
                    {liveStrip.weather.metric}
                  </p>
                </div>
              </GlassPanel>
            </div>

            {/* Mobile (< 768px) compact 2x2 frosted glass tile grid */}
            <div className="grid grid-cols-2 gap-2.5 md:hidden">
              <GlassPanel padding="sm" className="flex flex-col justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-500/15"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--status-open)] status-glow-open motion-safe:animate-pulse" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-primary">
                    {liveStrip.prislop.shortTitle}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--status-open)]">
                    {liveStrip.prislop.status}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-secondary tabular-nums">
                    {liveStrip.prislop.shortMetric}
                  </p>
                </div>
              </GlassPanel>

              <GlassPanel padding="sm" className="flex flex-col justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
                >
                  <Snowflake className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-primary">
                    {liveStrip.slope.shortTitle}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--status-open)]">
                    {liveStrip.slope.status}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-secondary tabular-nums">
                    {liveStrip.slope.shortMetric}
                  </p>
                </div>
              </GlassPanel>

              <GlassPanel padding="sm" className="flex flex-col justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
                >
                  <Snowflake className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-primary tabular-nums">
                    {liveStrip.gondola.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-secondary">
                    {liveStrip.gondola.metric}
                  </p>
                </div>
              </GlassPanel>

              <GlassPanel padding="sm" className="flex flex-col justify-between gap-2">
                <div className="relative h-7 w-11 overflow-hidden rounded-md border border-white/15 bg-slate-900">
                  <Image
                    src={WEATHER_THUMB_SRC}
                    alt={liveStrip.weather.title}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-primary">
                    {liveStrip.weather.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-secondary tabular-nums">
                    {liveStrip.weather.metric}
                  </p>
                </div>
              </GlassPanel>
            </div>
          </div>
        }
      />

      <section
        id="showcase"
        aria-label={dictionary.home.showcaseRegionLabel}
        className="scroll-mt-24 pt-4 sm:pt-6"
      >
        <Container>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
            {showcaseCards.map((card, index) => (
              <PhotoCard
                key={card.key}
                title={card.title}
                imageSrc={card.imageSrc}
                imageAlt={card.imageAlt}
                href={card.href}
                priority={index < 2}
                sizes="(max-width: 1024px) 50vw, 25vw"
              />
            ))}
          </div>

          <div className="mt-6 sm:mt-8">
            <ApiHealthIndicator health={health} locale={locale} dictionary={dictionary} />
          </div>
        </Container>
      </section>
    </div>
  );
}
