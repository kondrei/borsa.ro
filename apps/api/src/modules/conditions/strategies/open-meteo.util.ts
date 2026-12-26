import type { z } from 'zod';

export interface OpenMeteoCurrentRequest {
  readonly apiUrl: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly currentFields: readonly string[];
  readonly timeoutMs: number;
}

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export async function fetchOpenMeteoCurrent<T extends z.ZodType>(
  request: OpenMeteoCurrentRequest,
  schema: T,
  label: string,
): Promise<z.infer<T>> {
  const url = new URL(request.apiUrl);
  url.searchParams.set('latitude', String(request.latitude));
  url.searchParams.set('longitude', String(request.longitude));
  url.searchParams.set('timezone', 'Europe/Bucharest');
  url.searchParams.set('current', request.currentFields.join(','));
  url.searchParams.set('temperature_unit', 'celsius');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('precipitation_unit', 'mm');

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(request.timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo ${label} API returned HTTP ${String(response.status)}.`);
  }

  const rawBody: unknown = await response.json();
  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    throw new Error(`Open-Meteo ${label} API returned an unexpected payload.`);
  }

  return parsed.data;
}
