'use client';

import { ExternalLink, MapPin } from 'lucide-react';
import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

const DynamicMiniMapCanvas = dynamic(
  () => import('./mini-map-canvas').then((mod) => mod.MiniMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-52 w-full animate-pulse rounded-xl border border-white/10 bg-[var(--bg-surface)]" />
    ),
  },
);

export interface BusinessMiniMapProps {
  readonly latitude: number;
  readonly longitude: number;
  readonly title: string;
  readonly openInMapsLabel: string;
  readonly openInOsmLabel: string;
}

export function BusinessMiniMap({
  latitude,
  longitude,
  title,
  openInMapsLabel,
  openInOsmLabel,
}: Readonly<BusinessMiniMapProps>): ReactNode {
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${latitude},${longitude}`)}`;
  const osmUrl = `https://www.openstreetmap.org/?mlat=${encodeURIComponent(String(latitude))}&mlon=${encodeURIComponent(String(longitude))}#map=15/${encodeURIComponent(String(latitude))}/${encodeURIComponent(String(longitude))}`;

  return (
    <div className="space-y-3">
      <DynamicMiniMapCanvas latitude={latitude} longitude={longitude} title={title} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-muted tabular-nums">
          <MapPin className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
        </span>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent-alpine)] hover:text-sky-300"
          >
            <span>{openInMapsLabel}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>

          <a
            href={osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-secondary hover:text-primary"
          >
            <span>{openInOsmLabel}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
