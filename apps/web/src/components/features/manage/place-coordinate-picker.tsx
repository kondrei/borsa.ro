'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import type { PlaceCoordinatePickerClientProps } from './place-coordinate-picker-client';

const DynamicCoordinatePicker = dynamic<PlaceCoordinatePickerClientProps>(
  () => import('./place-coordinate-picker-client').then((mod) => mod.PlaceCoordinatePickerClient),
  { ssr: false },
);

export interface PlaceCoordinatePickerProps extends PlaceCoordinatePickerClientProps {
  readonly loadingLabel: string;
}

export function PlaceCoordinatePicker({
  latitude,
  longitude,
  onChange,
  loadingLabel,
}: Readonly<PlaceCoordinatePickerProps>): ReactNode {
  return (
    <div className="relative">
      <div className="sr-only">{loadingLabel}</div>
      <DynamicCoordinatePicker latitude={latitude} longitude={longitude} onChange={onChange} />
    </div>
  );
}
