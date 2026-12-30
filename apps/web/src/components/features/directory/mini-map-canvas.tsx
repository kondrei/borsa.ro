'use client';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, type ReactNode } from 'react';

export interface MiniMapCanvasProps {
  readonly latitude: number;
  readonly longitude: number;
  readonly title: string;
}

export function MiniMapCanvas({
  latitude,
  longitude,
  title,
}: Readonly<MiniMapCanvasProps>): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container, {
      center: [latitude, longitude],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const icon = L.divIcon({
      className: 'borsa-map-pin-wrapper',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      html: '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#38BDF8;border:2px solid #090E16;box-shadow:0 0 0 5px rgba(56,189,248,0.28);"></span>',
    });

    L.marker([latitude, longitude], { icon, title, alt: title }).addTo(map);
    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, title]);

  return (
    <div
      ref={containerRef}
      className="borsa-leaflet-container h-52 w-full rounded-xl border border-white/12"
    />
  );
}
