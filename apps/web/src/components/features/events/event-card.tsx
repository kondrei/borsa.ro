import type { EventResponse, EventStatus } from '@borsa/shared';
import { Clock, MapPin, Star } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { formatEventBadgeDate, formatEventTimeRange } from '@/lib/events/format-event';
import type { ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface EventCardLabels {
  readonly categoryLabel: string;
  readonly featuredBadge: string;
  readonly allDayLabel: string;
  readonly cancelledLabel: string;
}

export interface EventCardProps {
  event: EventResponse;
  locale: ContentLocale;
  labels: EventCardLabels;
}

function EventAlpineBackdrop(): ReactNode {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-gradient-to-br from-[#17253B] via-[#0F172A] to-[#090E16]"
    >
      <div className="absolute -top-10 right-0 h-32 w-32 rounded-full bg-amber-400/10 blur-3xl" />
      <svg
        viewBox="0 0 400 200"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full opacity-30"
      >
        <path
          d="M0 165L90 100L160 135L255 62L335 124L400 84V200H0V165Z"
          fill="#1E293B"
          fillOpacity="0.7"
        />
      </svg>
    </div>
  );
}

const STATUS_BADGE_MAP: Partial<Record<EventStatus, 'closed'>> = {
  cancelled: 'closed',
};

export function EventCard({ event, locale, labels }: Readonly<EventCardProps>): ReactNode {
  const { day, month } = formatEventBadgeDate(event.startsAt, locale);
  const timeRange = formatEventTimeRange(
    event.startsAt,
    event.endsAt,
    event.isAllDay,
    locale,
    labels.allDayLabel,
  );
  const statusVariant = STATUS_BADGE_MAP[event.status];

  return (
    <article
      data-testid={`event-card-${event.id}`}
      className={cn(
        'group relative isolate flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface)] shadow-xl shadow-black/35 motion-safe:transition-all motion-safe:duration-300',
        event.isFeatured
          ? 'border-amber-400/35 hover:border-amber-300/60'
          : 'border-white/10 hover:border-white/25',
      )}
    >
      <Link
        href={`/${locale}/evenimente/${event.slug}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
      >
        <div className="relative h-36 w-full overflow-hidden">
          <EventAlpineBackdrop />
          <div aria-hidden="true" className="alpine-card-scrim absolute inset-0" />

          <div className="absolute inset-x-3.5 top-3.5 z-10 flex items-start justify-between gap-2">
            {/* Tabular date badge */}
            <div className="alpine-glass flex flex-col items-center rounded-xl px-2.5 py-1 text-center tabular-nums">
              <span className="text-base font-bold leading-none text-white">{day}</span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-wider text-sky-300">
                {month}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Badge variant="alpine">{labels.categoryLabel}</Badge>
              {event.isFeatured ? (
                <Badge variant="warm" className="gap-1">
                  <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                  {labels.featuredBadge}
                </Badge>
              ) : null}
              {statusVariant ? (
                <Badge variant={statusVariant}>{labels.cancelledLabel}</Badge>
              ) : null}
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-4">
            <h3 className="font-display text-base sm:text-lg font-semibold leading-snug tracking-tight text-white group-hover:text-sky-200 transition-colors">
              {event.translation.title}
            </h3>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5 sm:p-4">
          {event.translation.summary ? (
            <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-secondary">
              {event.translation.summary}
            </p>
          ) : null}

          <div className="space-y-1.5 border-t border-white/10 pt-2.5 text-xs text-muted">
            {timeRange ? (
              <p className="flex items-center gap-1.5 tabular-nums text-secondary">
                <Clock className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                <span>{timeRange}</span>
              </p>
            ) : null}

            {event.venueName || event.venueAddress ? (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                <span className="line-clamp-1">
                  {[event.venueName, event.venueAddress].filter(Boolean).join(' · ')}
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
}
