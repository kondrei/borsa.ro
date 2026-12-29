import type { ConditionKind, ConditionSnapshotResponse } from '@borsa/shared';
import type { ContentLocale, ShellDictionary } from '@/lib/i18n';

export type VisualConditionStatus = 'open' | 'caution' | 'closed';

const INTL_LOCALE_MAP: Record<ContentLocale, string> = {
  ro: 'ro-RO',
  en: 'en-GB',
  it: 'it-IT',
};

export function resolveVisualStatus(snapshot: ConditionSnapshotResponse): VisualConditionStatus {
  if (snapshot.kind === 'road_prislop') {
    if (snapshot.payload.roadOpen === false || snapshot.severity === 'critical') {
      return 'closed';
    }
    if (
      snapshot.payload.chainsRequired === true ||
      snapshot.severity === 'warning' ||
      snapshot.severity === 'advisory'
    ) {
      return 'caution';
    }
    return 'open';
  }

  if (snapshot.kind === 'snow') {
    if (
      snapshot.severity === 'critical' ||
      (snapshot.payload.slopesTotal !== null &&
        snapshot.payload.slopesTotal !== undefined &&
        snapshot.payload.slopesTotal > 0 &&
        snapshot.payload.slopesOpen === 0)
    ) {
      return 'closed';
    }
    if (
      snapshot.severity === 'warning' ||
      snapshot.severity === 'advisory' ||
      (snapshot.payload.slopesTotal !== null &&
        snapshot.payload.slopesTotal !== undefined &&
        snapshot.payload.slopesOpen !== null &&
        snapshot.payload.slopesOpen !== undefined &&
        snapshot.payload.slopesOpen < snapshot.payload.slopesTotal)
    ) {
      return 'caution';
    }
    return 'open';
  }

  if (snapshot.severity === 'critical') {
    return 'closed';
  }
  if (snapshot.severity === 'warning' || snapshot.severity === 'advisory') {
    return 'caution';
  }
  return 'open';
}

export function getLocalizedConditionSummary(
  snapshot: ConditionSnapshotResponse,
  locale: ContentLocale,
): string {
  if (locale === 'en' && snapshot.summaryEn) {
    return snapshot.summaryEn;
  }
  if (locale === 'it' && snapshot.summaryIt) {
    return snapshot.summaryIt;
  }
  return snapshot.summaryRo;
}

export function getLocalizedStatusLabel(
  kind: ConditionKind,
  status: VisualConditionStatus,
  dictionary: ShellDictionary,
): string {
  const kindCopy = dictionary.conditions.kinds[kind];
  if (status === 'open') {
    return kindCopy.openLabel;
  }
  if (status === 'caution') {
    return kindCopy.cautionLabel;
  }
  return kindCopy.closedLabel;
}

export function formatBucharestTimestamp(isoDate: string, locale: ContentLocale): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function formatBucharestDate(isoDate: string, locale: ContentLocale): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatCompactConditionMetric(
  snapshot: ConditionSnapshotResponse,
  locale: ContentLocale,
  dictionary: ShellDictionary,
): string {
  const { payload } = snapshot;
  const parts: string[] = [];

  if (snapshot.kind === 'road_prislop') {
    if (typeof payload.temperatureC === 'number') {
      parts.push(`${Math.round(payload.temperatureC)}°C`);
    }
    if (payload.chainsRequired === true) {
      parts.push(dictionary.conditions.metrics.chainsRequired);
    } else {
      parts.push(getLocalizedConditionSummary(snapshot, locale));
    }
    return parts.join(' · ');
  }

  if (snapshot.kind === 'snow') {
    if (typeof payload.snowDepthCm === 'number') {
      parts.push(`${Math.round(payload.snowDepthCm)} cm`);
    }
    if (typeof payload.slopesOpen === 'number' && typeof payload.slopesTotal === 'number') {
      parts.push(
        `${payload.slopesOpen}/${payload.slopesTotal} ${dictionary.conditions.metrics.slopesOpen.toLowerCase()}`,
      );
    } else {
      parts.push(getLocalizedConditionSummary(snapshot, locale));
    }
    return parts.join(' · ');
  }

  if (typeof payload.temperatureC === 'number') {
    parts.push(`${Math.round(payload.temperatureC)}°C`);
  }
  parts.push(getLocalizedConditionSummary(snapshot, locale));
  return parts.join(' · ');
}
