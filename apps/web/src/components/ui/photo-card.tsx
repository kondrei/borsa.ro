import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Badge, type BadgeVariant } from './badge';

export interface PhotoCardProps {
  title: string;
  subtitle?: string | undefined;
  imageSrc?: string | undefined;
  imageAlt?: string | undefined;
  badge?: string | undefined;
  badgeVariant?: BadgeVariant | undefined;
  metric?: string | undefined;
  href?: string | undefined;
  sizes?: string | undefined;
  priority?: boolean | undefined;
  className?: string | undefined;
}

function AlpineFallbackBackdrop(): ReactNode {
  return (
    <div
      aria-hidden="true"
      data-testid="photo-card-fallback"
      className="absolute inset-0 bg-gradient-to-br from-[#162235] via-[#0F172A] to-[#090E16]"
    >
      <div className="absolute -top-12 right-0 h-44 w-44 rounded-full bg-sky-400/10 blur-3xl" />
      <svg
        viewBox="0 0 400 260"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full opacity-35"
      >
        <path
          d="M0 205L78 132L144 172L236 84L316 156L400 108V260H0V205Z"
          fill="url(#alpine-ridge-back)"
        />
        <path
          d="M0 226L98 164L176 202L264 128L352 186L400 162V260H0V226Z"
          fill="url(#alpine-ridge-front)"
        />
        <defs>
          <linearGradient
            id="alpine-ridge-back"
            x1="200"
            y1="84"
            x2="200"
            y2="260"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="1" stopColor="#090E16" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient
            id="alpine-ridge-front"
            x1="200"
            y1="128"
            x2="200"
            y2="260"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#1E293B" stopOpacity="0.85" />
            <stop offset="1" stopColor="#090E16" stopOpacity="1" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function PhotoCard({
  title,
  subtitle,
  imageSrc,
  imageAlt,
  badge,
  badgeVariant = 'alpine',
  metric,
  href,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw',
  priority = false,
  className,
}: Readonly<PhotoCardProps>): ReactNode {
  const hasImage = typeof imageSrc === 'string' && imageSrc.trim().length > 0;

  const content = (
    <article
      className={cn(
        'group relative isolate aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 bg-[var(--bg-surface)] shadow-xl shadow-black/35',
        className,
      )}
    >
      {hasImage ? (
        <Image
          src={imageSrc}
          alt={imageAlt ?? title}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-105"
        />
      ) : (
        <AlpineFallbackBackdrop />
      )}

      <div aria-hidden="true" className="alpine-card-scrim absolute inset-0" />

      {badge || metric ? (
        <div className="absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2">
          <div>{badge ? <Badge variant={badgeVariant}>{badge}</Badge> : null}</div>
          {metric ? (
            <span className="alpine-glass rounded-full px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
              {metric}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-4 md:p-5">
        <h3 className="font-display text-sm sm:text-base md:text-lg font-semibold leading-snug tracking-tight text-white">
          {title}
        </h3>
        {subtitle ? (
          <p className="mt-1 line-clamp-1 text-xs sm:text-sm leading-relaxed text-secondary">
            {subtitle}
          </p>
        ) : null}
      </div>
    </article>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
      >
        {content}
      </Link>
    );
  }

  return content;
}
