export interface ShellDictionary {
  brand: {
    name: string;
    tagline: string;
    region: string;
  };
  nav: {
    conditions: string;
    guides: string;
    directory: string;
    community: string;
    events: string;
    searchPlaceholder: string;
    addListingCta: string;
    addShortCta: string;
    openMenu: string;
    closeMenu: string;
    primaryNavigation: string;
    signIn: string;
    account: string;
    signOut: string;
  };
  mobileTabs: {
    home: string;
    search: string;
    post: string;
    events: string;
    account: string;
    label: string;
  };
  localeSwitcher: {
    label: string;
    names: {
      ro: string;
      en: string;
      it: string;
    };
  };
  home: {
    title: string;
    subtitle: string;
    conditionsRegionLabel: string;
    showcaseRegionLabel: string;
    liveStrip: {
      prislop: {
        title: string;
        shortTitle: string;
        status: string;
        metric: string;
        shortMetric: string;
      };
      slope: {
        title: string;
        shortTitle: string;
        status: string;
        metric: string;
        shortMetric: string;
      };
      gondola: {
        title: string;
        metric: string;
      };
      weather: {
        title: string;
        metric: string;
      };
    };
    cards: {
      trails: {
        title: string;
        alt: string;
      };
      winterGuide: {
        title: string;
        alt: string;
      };
      stays: {
        title: string;
        alt: string;
      };
      classifiedsEvents: {
        title: string;
        alt: string;
      };
    };
  };
  health: {
    label: string;
    endpointLabel: string;
    statusOk: string;
    statusDegraded: string;
    statusOffline: string;
    detailOk: string;
    detailDegraded: string;
    detailOffline: string;
    requestIdLabel: string;
    checkedAtLabel: string;
  };
  footer: {
    description: string;
    rights: string;
    sections: {
      explore: string;
      platform: string;
    };
    chapterNote: string;
  };
}

export const roDictionary: ShellDictionary = {
  brand: {
    name: 'BORȘA.RO',
    tagline: 'Portalul oficial al comunității și turismului din Borșa, Maramureș',
    region: 'Munții Rodnei · Maramureș',
  },
  nav: {
    conditions: 'Condiții Live',
    guides: 'Ghid Turistic',
    directory: 'Firme & Servicii',
    community: 'Comunitate',
    events: 'Evenimente',
    searchPlaceholder: 'Search',
    addListingCta: '+ Adaugă Anunț',
    addShortCta: '+ Adaugă',
    openMenu: 'Deschide meniul',
    closeMenu: 'Închide meniul',
    primaryNavigation: 'Navigare principală',
    signIn: 'Autentificare',
    account: 'Contul meu',
    signOut: 'Deconectare',
  },
  mobileTabs: {
    home: 'Acasă',
    search: 'Căutare',
    post: '+ Postează',
    events: 'Evenimente',
    account: 'Cont',
    label: 'Navigare mobilă',
  },
  localeSwitcher: {
    label: 'Schimbă limba',
    names: {
      ro: 'Română',
      en: 'English',
      it: 'Italiano',
    },
  },
  home: {
    title: 'BORȘA.RO',
    subtitle: 'Trăiește Muntele',
    conditionsRegionLabel: 'Condiții live în Borșa',
    showcaseRegionLabel: 'Repere și secțiuni Borșa',
    liveStrip: {
      prislop: {
        title: 'PASUL PRISLOP (DN18)',
        shortTitle: 'PASUL PRISLOP',
        status: 'DESCHIS',
        metric: '-4°C · Carosabil curățat',
        shortMetric: '-4°C · Curățat',
      },
      slope: {
        title: 'PÂRTIA OLIMPICĂ',
        shortTitle: 'PÂRTIA OLIMPICĂ',
        status: 'DESCHISĂ',
        metric: '45 cm Zăpadă · Telegondolă activă',
        shortMetric: '45 cm Zăpadă',
      },
      gondola: {
        title: '45 cm Zăpadă',
        metric: 'Telegondolă activă',
      },
      weather: {
        title: 'VREME LIVE',
        metric: '-3°C · NINDE SLAB',
      },
    },
    cards: {
      trails: {
        title: 'Trasee de iarnă: Pietrosul Rodnei',
        alt: 'Traseu de iarnă spre vârful Pietrosul Rodnei în Munții Rodnei',
      },
      winterGuide: {
        title: 'Ghidul Iernii: Complex Borșa',
        alt: 'Pârtia de schi și instalațiile din Complexul Turistic Borșa',
      },
      stays: {
        title: 'Cazare & Pensiuni',
        alt: 'Cabană alpină din lemn luminată cald pe timp de iarnă în Borșa',
      },
      classifiedsEvents: {
        title: 'Mica Publicitate & Evenimente',
        alt: 'Atmosferă de seară și evenimente locale în Borșa',
      },
    },
  },
  health: {
    label: 'Stare API Backend',
    endpointLabel: 'GET /api/v1/health',
    statusOk: 'Operațional',
    statusDegraded: 'Degradat',
    statusOffline: 'Offline',
    detailOk: 'Serviciul API și baza de date răspund normal.',
    detailDegraded: 'Serviciul API a raportat o stare degradată sau o eroare temporară.',
    detailOffline: 'Serverul API nu este accesibil momentan. Interfața rulează în mod degradat.',
    requestIdLabel: 'ID cerere',
    checkedAtLabel: 'Verificat la',
  },
  footer: {
    description:
      'Platforma digitală a orașului Borșa — condiții montane live, turism responsabil, afaceri locale și anunțuri comunitare.',
    rights: '© Borșa.ro. Toate drepturile rezervate.',
    sections: {
      explore: 'Explorează',
      platform: 'Platformă',
    },
    chapterNote: 'Fundație Dark-Mode Mountain Cinema · Next.js App Router + @borsa/shared',
  },
};
