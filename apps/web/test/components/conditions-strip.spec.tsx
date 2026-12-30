import type { ConditionOverviewResponse } from '@borsa/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConditionsStrip } from '@/components/features/conditions';
import { getDictionary } from '@/lib/i18n';

const SAMPLE_OVERVIEW: ConditionOverviewResponse = {
  timezone: 'Europe/Bucharest',
  generatedAt: '2026-12-29T12:00:00.000Z',
  items: [
    {
      id: 1,
      kind: 'road_prislop',
      severity: 'normal',
      source: 'upstream',
      summaryRo: 'Carosabil curățat',
      summaryEn: 'Cleared road',
      summaryIt: 'Strada pulita',
      payload: { temperatureC: -4, roadOpen: true, chainsRequired: false },
      fetchedAt: '2026-12-29T11:55:00.000Z',
      expiresAt: '2026-12-29T12:25:00.000Z',
      isStale: false,
      isManualOverride: false,
      overrideReason: null,
      overriddenByUserId: null,
      lastError: null,
      updatedAt: '2026-12-29T11:55:00.000Z',
    },
    {
      id: 2,
      kind: 'snow',
      severity: 'warning',
      source: 'upstream',
      summaryRo: 'Strat 45 cm, vânt pe creastă',
      summaryEn: '45 cm snow, ridge wind',
      summaryIt: '45 cm neve, vento in cresta',
      payload: { snowDepthCm: 45, slopesOpen: 2, slopesTotal: 4 },
      fetchedAt: '2026-12-29T11:40:00.000Z',
      expiresAt: '2026-12-29T11:50:00.000Z',
      isStale: true,
      isManualOverride: false,
      overrideReason: null,
      overriddenByUserId: null,
      lastError: 'Upstream timeout',
      updatedAt: '2026-12-29T11:40:00.000Z',
    },
    {
      id: 3,
      kind: 'weather',
      severity: 'critical',
      source: 'upstream',
      summaryRo: 'Viscol puternic',
      summaryEn: 'Severe blizzard',
      summaryIt: 'Tormenta di neve',
      payload: { temperatureC: -9, windKph: 70 },
      fetchedAt: '2026-12-29T11:50:00.000Z',
      expiresAt: '2026-12-29T12:20:00.000Z',
      isStale: false,
      isManualOverride: false,
      overrideReason: null,
      overriddenByUserId: null,
      lastError: null,
      updatedAt: '2026-12-29T11:50:00.000Z',
    },
  ],
};

describe('<ConditionsStrip>', () => {
  it('renders single-DOM open/caution/closed indicators and amber stale badge without responsive duplication', () => {
    const dictionary = getDictionary('ro');
    const { container } = render(
      <ConditionsStrip overview={SAMPLE_OVERVIEW} locale="ro" dictionary={dictionary} />,
    );

    expect(screen.getAllByTestId('condition-status-dot-open')).toHaveLength(1);
    expect(screen.getAllByText(dictionary.conditions.staleBadge)).toHaveLength(1);
    expect(screen.getAllByText(/PASUL PRISLOP/)).toHaveLength(1);
    expect(screen.getAllByText(/45 cm/)).toHaveLength(1);
    expect(screen.getAllByText(/DESCHIS/)).toHaveLength(1);
    expect(container.querySelectorAll('a')).toHaveLength(3);
    expect(container.querySelectorAll('img')).toHaveLength(1);
  });

  it('renders closed status indicator when Pasul Prislop road is closed', () => {
    const dictionary = getDictionary('en');
    const firstItem = SAMPLE_OVERVIEW.items[0];
    expect(firstItem).toBeDefined();
    if (!firstItem) {
      return;
    }
    const closedOverview: ConditionOverviewResponse = {
      ...SAMPLE_OVERVIEW,
      items: [
        {
          ...firstItem,
          severity: 'critical',
          payload: { temperatureC: -8, roadOpen: false, chainsRequired: true },
        },
      ],
    };

    render(<ConditionsStrip overview={closedOverview} locale="en" dictionary={dictionary} />);
    expect(screen.getAllByTestId('condition-status-dot-closed').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/CLOSED/).length).toBeGreaterThan(0);
  });

  it('renders a graceful dark-glass fallback when conditions API fails', () => {
    const dictionary = getDictionary('it');
    render(<ConditionsStrip overview={null} locale="it" dictionary={dictionary} />);

    expect(screen.getByText(dictionary.conditions.unavailableTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.conditions.unavailableDetail)).toBeInTheDocument();
  });
});
