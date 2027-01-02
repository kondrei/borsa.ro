'use client';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, type ReactNode } from 'react';

export const BORSA_DEFAULT_COORDS = {
  latitude: 47.655,
  longitude: 24.663,
} as const;

export interface PlaceCoordinatePickerClientProps {
  readonly latitude: number;
  readonly longitude: number;
  readonly onChange: (coords: { readonly latitude: number; readonly longitude: number }) => void;
}

function roundCoord(value: number): number {
  return Math.round(value * 100000) / 100000;
}

export function PlaceCoordinatePickerClient({
  latitude,
  longitude,
  onChange,
}: Readonly<PlaceCoordinatePickerClientProps>): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container, {
      center: [latitude, longitude],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const icon = L.divIcon({
      className: 'borsa-map-pin-wrapper',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      html: '<span style="display:block;width:20px;height:20px;border-radius:9999px;background:#38BDF8;border:2.5px solid #090E16;box-shadow:0 0 0 6px rgba(56,189,248,0.28);cursor:grab;"></span>',
    });

    const marker = L.marker([latitude, longitude], {
      icon,
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current({
        latitude: roundCoord(pos.lat),
        longitude: roundCoord(pos.lng),
      });
    });

    map.on('click', (event: L.LeafletMouseEvent) => {
      const nextLat = roundCoord(event.latlng.lat);
      const nextLng = roundCoord(event.latlng.lng);
      marker.setLatLng([nextLat, nextLng]);
      onChangeRef.current({ latitude: nextLat, longitude: nextLng });
    });

    mapRef.current = map;
    markerRef.current = marker;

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
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const marker = markerRef.current;
    const map = mapRef.current;
    if (!marker || !map) {
      return;
    }
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      const current = marker.getLatLng();
      if (Math.abs(current.lat - latitude) > 1e-6 || Math.abs(current.lng - longitude) > 1e-6) {
        marker.setLatLng([latitude, longitude]);
        map.panTo([latitude, longitude], { animate: false });
      }
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      className="borsa-leaflet-container h-72 w-full rounded-xl border border-[var(--glass-border)]"
    />
  );
}
