import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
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

  it('renders PageHero in backdrop variant with blended hero image and foreground content', () => {
    render(
      <PageHero variant="backdrop" imageSrc={PAGE_HERO_IMAGES.chalets}>
        <h1>Contul meu</h1>
      </PageHero>,
    );

    expect(screen.getByTestId('page-hero-backdrop')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Contul meu' })).toBeInTheDocument();
  });

  it('renders PageHero in banner variant with eyebrow, title, subtitle, and children', () => {
    render(
      <PageHero
        variant="banner"
        eyebrow="Ghid Turistic"
        title="Munții Rodnei"
        subtitle="Trasee și condiții actualizate din Borșa."
        imageSrc={PAGE_HERO_IMAGES.trails}
        imageAlt="Munții Rodnei"
      >
        <p>Lista traseelor</p>
      </PageHero>,
    );

    expect(screen.getByText('Ghid Turistic')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Munții Rodnei' })).toBeInTheDocument();
    expect(screen.getByText('Trasee și condiții actualizate din Borșa.')).toBeInTheDocument();
    expect(screen.getByText('Lista traseelor')).toBeInTheDocument();
  });

  it('renders AuthShell inside a blended PageHero backdrop', () => {
    render(
      <AuthShell
        locale="ro"
        title="Autentificare"
        subtitle="Intră în contul tău Borșa.ro."
        backLabel="Înapoi la Borșa.ro"
      >
        <p>Formular</p>
      </AuthShell>,
    );

    expect(screen.getByTestId('page-hero-backdrop')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Autentificare' })).toBeInTheDocument();
    expect(screen.getByText('Formular')).toBeInTheDocument();
  });
});
