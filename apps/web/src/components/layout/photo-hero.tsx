import Image from 'next/image';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { cn } from '@/lib/utils/cn';

export interface PhotoHeroProps {
  eyebrow?: string | undefined;
  title: string;
  subtitle: string;
  imageSrc?: string | undefined;
  imageAlt?: string | undefined;
  actions?: ReactNode;
  bottomSlot?: ReactNode;
  className?: string | undefined;
}

function AlpineCinemaBackdrop(): ReactNode {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#0E1B2E] via-[#0B1322] to-[#090E16]"
    >
      <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-sky-400/15 blur-[120px]" />
      <div className="absolute top-12 right-12 h-72 w-72 rounded-full bg-amber-400/10 blur-[110px]" />
      <svg
        viewBox="0 0 1440 720"
        fill="none"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full opacity-80"
      >
        <path
          d="M0 470L185 335L350 410L565 210L785 365L1035 165L1245 320L1440 245V720H0V470Z"
          fill="url(#hero-ridge-far)"
        />
        <path
          d="M0 540L240 400L445 480L705 290L945 450L1190 295L1440 415V720H0V540Z"
          fill="url(#hero-ridge-mid)"
        />
        <path
          d="M0 610L290 505L575 570L850 445L1140 555L1440 485V720H0V610Z"
          fill="url(#hero-ridge-near)"
        />
        <defs>
          <linearGradient
            id="hero-ridge-far"
            x1="720"
            y1="165"
            x2="720"
            y2="720"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="0.65" stopColor="#0F172A" stopOpacity="0.85" />
            <stop offset="1" stopColor="#090E16" />
          </linearGradient>
          <linearGradient
            id="hero-ridge-mid"
            x1="720"
            y1="290"
            x2="720"
            y2="720"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#1E293B" stopOpacity="0.92" />
            <stop offset="1" stopColor="#090E16" />
          </linearGradient>
          <linearGradient
            id="hero-ridge-near"
            x1="720"
            y1="445"
            x2="720"
            y2="720"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#111827" stopOpacity="0.95" />
            <stop offset="1" stopColor="#090E16" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function PhotoHero({
  eyebrow,
  title,
  subtitle,
  imageSrc,
  imageAlt,
  actions,
  bottomSlot,
  className,
}: Readonly<PhotoHeroProps>): ReactNode {
  const hasImage = typeof imageSrc === 'string' && imageSrc.trim().length > 0;

  return (
    <section
      className={cn(
        'relative isolate -mt-16 flex min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] flex-col justify-end overflow-hidden',
        className,
      )}
    >
      {hasImage ? (
        <Image
          src={imageSrc}
          alt={imageAlt ?? title}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      ) : (
        <AlpineCinemaBackdrop />
      )}

      {/* Dual atmospheric readability scrims */}
      <div aria-hidden="true" className="alpine-scrim-bottom absolute inset-0" />
      <div aria-hidden="true" className="alpine-scrim-left absolute inset-0" />

      <Container className="relative z-10 pb-6 pt-28 sm:pb-8 sm:pt-36 lg:pb-10 lg:pt-44">
        <div className="max-w-3xl">
          {eyebrow ? (
            <Badge variant="alpine" dot className="mb-4">
              {eyebrow}
            </Badge>
          ) : null}

          <h1 className="font-display text-[clamp(2.25rem,5.5vw,4.5rem)] font-bold leading-[1.05] tracking-tight text-white">
            {title}
          </h1>

          <p className="mt-2 sm:mt-3 max-w-2xl text-[clamp(1.125rem,2vw,1.625rem)] font-medium leading-snug text-slate-200/90">
            {subtitle}
          </p>

          {actions ? <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>

        {bottomSlot ? <div className="mt-10 sm:mt-14 lg:mt-16">{bottomSlot}</div> : null}
      </Container>
    </section>
  );
}
