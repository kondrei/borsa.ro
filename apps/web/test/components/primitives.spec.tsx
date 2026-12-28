import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GlassPanel, PhotoCard } from '@/components/ui';

describe('Base Dark-Mode Mountain Cinema primitives', () => {
  it('renders GlassPanel with alpine glass surface classes and children', () => {
    render(
      <GlassPanel data-testid="glass-surface">
        <span>Pasul Prislop</span>
      </GlassPanel>,
    );

    const panel = screen.getByTestId('glass-surface');
    expect(panel).toBeInTheDocument();
    expect(panel.className).toContain('alpine-glass');
    expect(screen.getByText('Pasul Prislop')).toBeInTheDocument();
  });

  it('renders PhotoCard with title, subtitle, badge, metric, and alpine fallback when imageSrc is omitted', () => {
    render(
      <PhotoCard
        title="Cascada Cailor"
        subtitle="Cel mai înalt traseu de cascadă din Munții Rodnei."
        badge="Ghid Turistic"
        metric="2303 m"
      />,
    );

    expect(screen.getByRole('heading', { name: 'Cascada Cailor' })).toBeInTheDocument();
    expect(
      screen.getByText('Cel mai înalt traseu de cascadă din Munții Rodnei.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ghid Turistic')).toBeInTheDocument();
    expect(screen.getByText('2303 m')).toBeInTheDocument();
    expect(screen.getByTestId('photo-card-fallback')).toBeInTheDocument();
  });

  it('renders PhotoCard wrapped in a link when href is provided', () => {
    render(<PhotoCard title="Pârtia Olimpică" href="/ro#conditions" />);

    const link = screen.getByRole('link', { name: /Pârtia Olimpică/i });
    expect(link).toHaveAttribute('href', '/ro#conditions');
  });
});
