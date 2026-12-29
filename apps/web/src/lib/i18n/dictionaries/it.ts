import type { ShellDictionary } from './ro';

export const itDictionary: ShellDictionary = {
  brand: {
    name: 'BORȘA.RO',
    tagline: 'Il portale ufficiale della comunità e del turismo alpino di Borșa, Maramureș',
    region: 'Monti Rodna · Maramureș',
  },
  nav: {
    conditions: 'Condizioni Live',
    guides: 'Guida Turistica',
    directory: 'Attività Locali',
    community: 'Comunità',
    events: 'Eventi',
    searchPlaceholder: 'Cerca',
    addListingCta: '+ Pubblica Annuncio',
    addShortCta: '+ Pubblica',
    openMenu: 'Apri menu di navigazione',
    closeMenu: 'Chiudi menu di navigazione',
    primaryNavigation: 'Navigazione principale',
    signIn: 'Accedi',
    account: 'Il mio account',
    signOut: 'Esci',
  },
  mobileTabs: {
    home: 'Home',
    search: 'Cerca',
    post: '+ Pubblica',
    events: 'Eventi',
    account: 'Account',
    label: 'Navigazione mobile',
  },
  localeSwitcher: {
    label: 'Cambia lingua',
    names: {
      ro: 'Română',
      en: 'English',
      it: 'Italiano',
    },
  },
  home: {
    title: 'BORȘA.RO',
    subtitle: 'Vivi la Montagna',
    conditionsRegionLabel: 'Condizioni live a Borșa',
    showcaseRegionLabel: 'Esperienze e sezioni di Borșa',
    liveStrip: {
      prislop: {
        title: 'PASSO PRISLOP (DN18)',
        shortTitle: 'PASSO PRISLOP',
        status: 'APERTO',
        metric: '-4°C · Strada pulita',
        shortMetric: '-4°C · Pulita',
      },
      slope: {
        title: 'PISTA OLIMPICA',
        shortTitle: 'PISTA OLIMPICA',
        status: 'APERTA',
        metric: '45 cm Neve · Cabinovia attiva',
        shortMetric: '45 cm Neve',
      },
      gondola: {
        title: '45 cm Neve',
        metric: 'Cabinovia attiva',
      },
      weather: {
        title: 'METEO LIVE',
        metric: '-3°C · NEVE DEBOLE',
      },
    },
    cards: {
      trails: {
        title: 'Sentieri invernali: Pietrosul Rodnei',
        alt: 'Sentiero invernale verso la vetta del Pietrosul Rodnei',
      },
      winterGuide: {
        title: 'Guida Invernale: Complex Borșa',
        alt: 'Pista da sci e impianti di risalita a Complex Borșa',
      },
      stays: {
        title: 'Alloggi & Pensioni',
        alt: 'Chalet alpino in legno illuminato nella neve a Borșa',
      },
      classifiedsEvents: {
        title: 'Annunci & Eventi',
        alt: 'Atmosfera serale ed eventi locali a Borșa',
      },
    },
  },
  health: {
    label: 'Stato API Backend',
    endpointLabel: 'GET /api/v1/health',
    statusOk: 'Operativo',
    statusDegraded: 'Degradato',
    statusOffline: 'Offline',
    detailOk: 'Il servizio API e il database rispondono correttamente.',
    detailDegraded: 'Il servizio API ha segnalato uno stato degradato o un errore temporaneo.',
    detailOffline:
      'Server API non raggiungibile al momento. Interfaccia attiva in modalità fallback.',
    requestIdLabel: 'ID richiesta',
    checkedAtLabel: 'Verificato alle',
  },
  footer: {
    description:
      'Il portale digitale di Borșa — condizioni alpine live, turismo responsabile, imprese locali e annunci della comunità.',
    rights: '© Borșa.ro. Tutti i diritti riservati.',
    sections: {
      explore: 'Esplora',
      platform: 'Piattaforma',
    },
    chapterNote: 'Fondamenta Dark-Mode Mountain Cinema · Next.js App Router + @borsa/shared',
  },
};
