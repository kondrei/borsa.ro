'use client';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Compass, RotateCcw, Search } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { roundCoordinate, type BoundingBox } from '@/lib/directory/query-params';
import type { ContentLocale } from '@/lib/i18n';

export interface DirectoryMapPin {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
  readonly typeLabel: string;
  readonly address: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly isFeatured: boolean;
}

export interface DirectoryMapLabels {
  readonly searchThisArea: string;
  readonly clearBounds: string;
  readonly mapPopupCta: string;
  readonly mapUnavailableTitle: string;
  readonly mapUnavailableDetail: string;
  readonly mapRegionLabel: string;
  readonly featuredBadge: string;
}

export interface DirectoryMapClientProps {
  locale: ContentLocale;
  pins: readonly DirectoryMapPin[];
  activeBbox?: BoundingBox | undefined;
  highlightedId: number | null;
  labels: DirectoryMapLabels;
  onSearchArea: (bbox: BoundingBox) => void;
  onClearBounds: () => void;
  onPinHover: (businessId: number | null) => void;
}

const BORSA_CENTER: [number, number] = [47.6553, 24.6632];
const DEFAULT_ZOOM = 13;
const DARK_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function buildPinIcon(isFeatured: boolean, isHighlighted: boolean): L.DivIcon {
  const fill = isFeatured ? '#F59E0B' : '#38BDF8';
  const ring = isHighlighted ? '0 0 0 6px rgba(56,189,248,0.35)' : '0 4px 12px rgba(0,0,0,0.5)';
  const size = isHighlighted ? 20 : isFeatured ? 16 : 14;

  return L.divIcon({
    className: 'borsa-map-pin-wrapper',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:2px solid #090E16;box-shadow:${ring};transition:transform 150ms ease;"></span>`,
  });
}

function createSafePopupElement(
  pin: DirectoryMapPin,
  locale: ContentLocale,
  ctaLabel: string,
  featuredLabel: string,
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'space-y-1.5 text-left';

  const metaRow = document.createElement('div');
  metaRow.className = 'flex items-center gap-1.5 text-[11px] font-medium text-sky-300';
  metaRow.textContent = pin.isFeatured ? `${pin.typeLabel} · ${featuredLabel}` : pin.typeLabel;
  wrapper.appendChild(metaRow);

  const title = document.createElement('p');
  title.className = 'font-semibold text-sm text-slate-50 leading-snug';
  title.textContent = pin.name;
  wrapper.appendChild(title);

  const address = document.createElement('p');
  address.className = 'text-xs text-slate-300 leading-snug';
  address.textContent = pin.address;
  wrapper.appendChild(address);

  const link = document.createElement('a');
  link.href = `/${locale}/firme/${encodeURIComponent(pin.slug)}`;
  link.className =
    'mt-2 inline-flex items-center rounded-lg border border-sky-400/40 bg-sky-400/15 px-2.5 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-400/25';
  link.textContent = ctaLabel;
  wrapper.appendChild(link);

  return wrapper;
}

export function DirectoryMapClient({
  locale,
  pins,
  activeBbox,
  highlightedId,
  labels,
  onSearchArea,
  onClearBounds,
  onPinHover,
}: Readonly<DirectoryMapClientProps>): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());
  const suppressMoveEndRef = useRef<boolean>(false);

  const [pendingBounds, setPendingBounds] = useState<BoundingBox | null>(null);
  const [tileErrorCount, setTileErrorCount] = useState<number>(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container, {
      center: BORSA_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const tileLayer = L.tileLayer(DARK_TILE_URL, {
      attribution: DARK_TILE_ATTRIBUTION,
      maxZoom: 19,
    });

    tileLayer.on('tileerror', () => {
      setTileErrorCount((count) => count + 1);
    });

    tileLayer.addTo(map);

    map.on('moveend', () => {
      if (suppressMoveEndRef.current) {
        suppressMoveEndRef.current = false;
        return;
      }
      const bounds = map.getBounds();
      setPendingBounds({
        minLat: roundCoordinate(bounds.getSouth()),
        maxLat: roundCoordinate(bounds.getNorth()),
        minLng: roundCoordinate(bounds.getWest()),
        maxLng: roundCoordinate(bounds.getEast()),
      });
    });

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
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    for (const marker of markersRef.current.values()) {
      marker.remove();
    }
    markersRef.current.clear();

    for (const pin of pins) {
      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: buildPinIcon(pin.isFeatured, highlightedId === pin.id),
        title: pin.name,
        alt: pin.name,
      });

      const popupContent = createSafePopupElement(
        pin,
        locale,
        labels.mapPopupCta,
        labels.featuredBadge,
      );
      marker.bindPopup(popupContent, { className: 'borsa-leaflet-popup' });
      marker.on('mouseover', () => onPinHover(pin.id));
      marker.on('mouseout', () => onPinHover(null));
      marker.addTo(map);
      markersRef.current.set(pin.id, marker);
    }
  }, [pins, locale, labels.mapPopupCta, labels.featuredBadge, highlightedId, onPinHover]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    suppressMoveEndRef.current = true;
    if (activeBbox) {
      map.fitBounds(
        [
          [activeBbox.minLat, activeBbox.minLng],
          [activeBbox.maxLat, activeBbox.maxLng],
        ],
        { padding: [24, 24], animate: false },
      );
      setPendingBounds(null);
      return;
    }

    if (pins.length > 0) {
      const bounds = L.latLngBounds(pins.map((pin) => [pin.latitude, pin.longitude]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14, animate: false });
      setPendingBounds(null);
      return;
    }

    map.setView(BORSA_CENTER, DEFAULT_ZOOM, { animate: false });
    setPendingBounds(null);
  }, [activeBbox, pins]);

  const showTileFallback = tileErrorCount >= 4;

  return (
    <div
      role="region"
      aria-label={labels.mapRegionLabel}
      className="relative h-full w-full overflow-hidden rounded-2xl border border-white/12 bg-[var(--bg-surface)] shadow-xl shadow-black/40"
    >
      <div ref={containerRef} className="borsa-leaflet-container h-full w-full" />

      {/* Top floating action bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-center justify-center gap-2">
        {pendingBounds ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              onSearchArea(pendingBounds);
              setPendingBounds(null);
            }}
            data-testid="search-this-area-button"
            className="pointer-events-auto rounded-full shadow-lg shadow-black/50"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.searchThisArea}</span>
          </Button>
        ) : null}

        {activeBbox ? (
          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={() => {
              setPendingBounds(null);
              onClearBounds();
            }}
            data-testid="map-clear-bounds-button"
            className="pointer-events-auto rounded-full"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.clearBounds}</span>
          </Button>
        ) : null}
      </div>

      {showTileFallback ? (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[400]">
          <div className="alpine-glass flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs">
            <Compass className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <div>
              <p className="font-semibold text-primary">{labels.mapUnavailableTitle}</p>
              <p className="text-secondary">{labels.mapUnavailableDetail}</p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
