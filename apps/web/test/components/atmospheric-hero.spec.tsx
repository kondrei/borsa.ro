import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AtmosphericHero } from '@/components/hero';
import type { AtmosphericContext, HeroAsset } from '@/lib/atmosphere';

const WINTER_DAY: AtmosphericContext = {
  weather: 'clear',
  timeOfDay: 'day',
  season: 'winter',
  isOverride: false,
};

const WINTER_NIGHT: AtmosphericContext = {
  weather: 'snow',
  timeOfDay: 'night',
  season: 'winter',
  isOverride: false,
};

const BRIGHT_DAY_HERO: HeroAsset = {
  id: 'bright-day-test',
  src: '/images/heroes/pietrosul-clear-day-winter.jpg',
  screenKey: 'conditions',
  weathers: ['clear'],
  timesOfDay: ['day'],
  seasons: ['winter'],
  focalPoint: '50% 40%',
  scrimStrength: 'strong',
  credit: {
    isAiPlaceholder: true,
  },
  alt: {
    ro: 'Vârful Pietrosul iarna',
    en: 'Pietrosul peak in winter',
    it: 'Vetta Pietrosul in inverno',
  },
};

const NIGHT_PHOTOGRAPHER_HERO: HeroAsset = {
  id: 'night-real-photo',
  src: '/images/heroes/slopes-snow-night-winter.jpg',
  screenKey: 'home',
  weathers: ['snow'],
  timesOfDay: ['night'],
  seasons: ['winter'],
  focalPoint: '55% 45%',
  scrimStrength: 'light',
  credit: {
    photographerName: 'Ion Popescu',
    locationLabel: 'Borșa, Maramureș',
    portfolioUrl: 'https://example.com/ion',
    isAiPlaceholder: false,
  },
  alt: {
    ro: 'Pârtia Olimpică noaptea',
    en: 'Olympic slope at night',
    it: 'Pista Olimpica di notte',
  },
};

describe('<AtmosphericHero>', () => {
  it('applies strong scrims on bright day photos and hides credit for AI placeholders', () => {
    const { container } = render(
      <AtmosphericHero
        screenKey="conditions"
        atmosphere={WINTER_DAY}
        locale="ro"
        title="Condiții Live"
        heroOverride={BRIGHT_DAY_HERO}
      />,
    );

    const section = container.querySelector('section');
    expect(section?.getAttribute('data-scrim-strength')).toBe('strong');
    expect(screen.getByTestId('hero-scrim-bottom').className).toContain(
      'alpine-scrim-bottom-strong',
    );
    expect(screen.getByTestId('hero-scrim-left').className).toContain('alpine-scrim-left-strong');
    expect(screen.queryByTestId('hero-photo-credit')).toBeNull();
  });

  it('applies light scrims on night photos and renders photographer credit when provided', () => {
    const { container } = render(
      <AtmosphericHero
        screenKey="home"
        atmosphere={WINTER_NIGHT}
        locale="ro"
        title="BORȘA.RO"
        heroOverride={NIGHT_PHOTOGRAPHER_HERO}
        photoCreditPrefix="Foto"
      />,
    );

    const section = container.querySelector('section');
    expect(section?.getAttribute('data-scrim-strength')).toBe('light');
    expect(screen.getByTestId('hero-scrim-bottom').className).toContain(
      'alpine-scrim-bottom-light',
    );
    expect(screen.getByTestId('hero-photo-credit')).toHaveTextContent(
      'Foto: Ion Popescu · Borșa, Maramureș',
    );
  });
});
