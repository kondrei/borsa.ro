import type { BusinessListingResponse } from '@borsa/shared';
import { MapPin, ShieldCheck, Star } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { evaluateOpeningHours } from '@/lib/directory/opening-hours';
import type { ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface BusinessCardLabels {
  readonly typeLabel: string;
  readonly featuredBadge: string;
  readonly verifiedBadge: string;
  readonly openNowLabel: string;
  readonly closedNowLabel: string;
  readonly unspecifiedHoursLabel: string;
  readonly noCoordinatesLabel: string;
}

export interface BusinessCardProps {
  business: BusinessListingResponse;
  locale: ContentLocale;
  labels: BusinessCardLabels;
  isHighlighted?: boolean | undefined;
  onHoverChange?: ((businessId: number | null) => void) | undefined;
}

function CardAlpineBackdrop(): ReactNode {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-gradient-to-br from-[#162235] via-[#0F172A] to-[#090E16]"
    >
      <div className="absolute -top-10 right-0 h-36 w-36 rounded-full bg-sky-400/10 blur-3xl" />
      <svg
        viewBox="0 0 400 220"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full opacity-30"
      >
        <path
          d="M0 175L84 108L152 146L242 68L326 132L400 92V220H0V175Z"
          fill="#1E293B"
          fillOpacity="0.65"
        />
      </svg>
    </div>
  );
}

export function BusinessCard({
  business,
  locale,
  labels,
  isHighlighted = false,
  onHoverChange,
}: Readonly<BusinessCardProps>): ReactNode {
  const hoursEvaluation = evaluateOpeningHours(business.openingHours);
  const hasCoordinates =
    (business.latitude !== null && business.longitude !== null) ||
    (business.place !== null &&
      business.place.latitude !== undefined &&
      business.place.longitude !== undefined);

  const statusBadge =
    hoursEvaluation.status === 'open'
      ? { variant: 'open' as const, label: labels.openNowLabel, dot: true }
      : hoursEvaluation.status === 'closed'
        ? { variant: 'closed' as const, label: labels.closedNowLabel, dot: true }
        : { variant: 'neutral' as const, label: labels.unspecifiedHoursLabel, dot: false };

  return (
    <article
      data-testid={`business-card-${business.id}`}
      onMouseEnter={onHoverChange ? () => onHoverChange(business.id) : undefined}
      onMouseLeave={onHoverChange ? () => onHoverChange(null) : undefined}
      onFocus={onHoverChange ? () => onHoverChange(business.id) : undefined}
      onBlur={onHoverChange ? () => onHoverChange(null) : undefined}
      className={cn(
        'group relative isolate flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface)] shadow-xl shadow-black/35 motion-safe:transition-all motion-safe:duration-300',
        isHighlighted
          ? 'border-sky-400/70 ring-2 ring-sky-400/35'
          : business.isFeatured
            ? 'border-amber-400/35 hover:border-amber-300/60'
            : 'border-white/10 hover:border-white/25',
      )}
    >
      <Link
        href={`/${locale}/firme/${business.slug}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
      >
        {/* Top visual header with dark alpine backdrop + badges */}
        <div className="relative h-36 sm:h-40 w-full overflow-hidden">
          <CardAlpineBackdrop />
          <div aria-hidden="true" className="alpine-card-scrim absolute inset-0" />

          <div className="absolute inset-x-3.5 top-3.5 z-10 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="alpine">{labels.typeLabel}</Badge>
              {business.isFeatured ? (
                <Badge variant="warm" className="gap-1">
                  <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                  {labels.featuredBadge}
                </Badge>
              ) : null}
            </div>

            {business.isVerified ? (
              <Badge variant="open" className="gap-1">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {labels.verifiedBadge}
              </Badge>
            ) : null}
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-4">
            <h3 className="font-display text-base sm:text-lg font-semibold leading-snug tracking-tight text-white group-hover:text-sky-200 transition-colors">
              {business.translation.name}
            </h3>
          </div>
        </div>

        {/* Body metadata */}
        <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
          <div className="space-y-2">
            {business.translation.shortDescription ? (
              <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-secondary">
                {business.translation.shortDescription}
              </p>
            ) : null}

            <p className="flex items-start gap-1.5 text-xs text-muted">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
              <span className="line-clamp-1">{business.address}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
            <Badge variant={statusBadge.variant} dot={statusBadge.dot} className="tabular-nums">
              {statusBadge.label}
            </Badge>

            {!hasCoordinates ? (
              <span className="text-[11px] text-muted">{labels.noCoordinatesLabel}</span>
            ) : business.priceTier !== null ? (
              <span className="text-xs font-semibold text-amber-300 tabular-nums">
                {'€'.repeat(business.priceTier)}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
}
