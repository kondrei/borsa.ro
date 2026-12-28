import type { ShellDictionary } from './ro';

export const enDictionary: ShellDictionary = {
  brand: {
    name: 'BORȘA.RO',
    tagline: 'The official community and mountain travel portal for Borșa, Maramureș',
    region: 'Rodna Mountains · Maramureș',
  },
  nav: {
    conditions: 'Live Conditions',
    guides: 'Travel Guide',
    directory: 'Directory',
    community: 'Community',
    events: 'Events',
    searchPlaceholder: 'Search',
    addListingCta: '+ Post Listing',
    addShortCta: '+ Post',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    primaryNavigation: 'Primary navigation',
    signIn: 'Sign in',
    account: 'My account',
    signOut: 'Sign out',
  },
  mobileTabs: {
    home: 'Home',
    search: 'Search',
    post: '+ Post',
    events: 'Events',
    account: 'Account',
    label: 'Mobile navigation',
  },
  localeSwitcher: {
    label: 'Switch language',
    names: {
      ro: 'Română',
      en: 'English',
      it: 'Italiano',
    },
  },
  home: {
    title: 'BORȘA.RO',
    subtitle: 'Experience the Mountain',
    conditionsRegionLabel: 'Live mountain conditions in Borșa',
    showcaseRegionLabel: 'Highlights and sections in Borșa',
    liveStrip: {
      prislop: {
        title: 'PASUL PRISLOP (DN18)',
        shortTitle: 'PASUL PRISLOP',
        status: 'OPEN',
        metric: '-4°C · Road cleared',
        shortMetric: '-4°C · Cleared',
      },
      slope: {
        title: 'OLYMPIC SLOPE',
        shortTitle: 'OLYMPIC SLOPE',
        status: 'OPEN',
        metric: '45 cm Snow · Gondola active',
        shortMetric: '45 cm Snow',
      },
      gondola: {
        title: '45 cm Snow',
        metric: 'Gondola active',
      },
      weather: {
        title: 'LIVE WEATHER',
        metric: '-3°C · LIGHT SNOW',
      },
    },
    cards: {
      trails: {
        title: 'Winter Trails: Pietrosul Rodnei',
        alt: 'Winter alpine ridge trail leading toward Pietrosul Rodnei peak',
      },
      winterGuide: {
        title: 'Winter Guide: Complex Borșa',
        alt: 'Snowy ski slope and lifts at Complex Turistic Borșa',
      },
      stays: {
        title: 'Stays & Guesthouses',
        alt: 'Warm illuminated wooden alpine chalet in snow in Borșa',
      },
      classifiedsEvents: {
        title: 'Classifieds & Events',
        alt: 'Evening alpine village lights and local events in Borșa',
      },
    },
  },
  health: {
    label: 'Backend API Status',
    endpointLabel: 'GET /api/v1/health',
    statusOk: 'Operational',
    statusDegraded: 'Degraded',
    statusOffline: 'Offline',
    detailOk: 'API service and database are responding normally.',
    detailDegraded: 'The API reported a degraded state or temporary error.',
    detailOffline:
      'Backend API is currently unreachable. The shell is running in graceful fallback mode.',
    requestIdLabel: 'Request ID',
    checkedAtLabel: 'Checked at',
  },
  footer: {
    description:
      'The digital portal of Borșa — live mountain conditions, responsible tourism, local businesses, and community notices.',
    rights: '© Borșa.ro. All rights reserved.',
    sections: {
      explore: 'Explore',
      platform: 'Platform',
    },
    chapterNote: 'Dark-Mode Mountain Cinema Foundation · Next.js App Router + @borsa/shared',
  },
};
