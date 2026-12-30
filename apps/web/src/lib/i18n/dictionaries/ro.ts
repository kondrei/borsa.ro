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
  atmosphere: {
    photoCreditPrefix: string;
    devOverrideBadge: string;
    weathers: {
      clear: string;
      cloudy: string;
      rain: string;
      snow: string;
      fog_mist: string;
      storm: string;
    };
    timesOfDay: {
      dawn: string;
      day: string;
      dusk: string;
      night: string;
    };
    seasons: {
      winter: string;
      spring: string;
      summer: string;
      autumn: string;
    };
  };
  conditions: {
    pageTitle: string;
    pageSubtitle: string;
    pageEyebrow: string;
    viewAllLink: string;
    staleBadge: string;
    manualOverrideBadge: string;
    overrideReasonLabel: string;
    updatedAtLabel: string;
    expiresAtLabel: string;
    timezoneLabel: string;
    unavailableTitle: string;
    unavailableDetail: string;
    status: {
      open: string;
      caution: string;
      closed: string;
    };
    severity: {
      normal: string;
      advisory: string;
      warning: string;
      critical: string;
    };
    kinds: {
      road_prislop: {
        title: string;
        shortTitle: string;
        openLabel: string;
        cautionLabel: string;
        closedLabel: string;
      };
      snow: {
        title: string;
        shortTitle: string;
        openLabel: string;
        cautionLabel: string;
        closedLabel: string;
      };
      weather: {
        title: string;
        shortTitle: string;
        openLabel: string;
        cautionLabel: string;
        closedLabel: string;
      };
    };
    metrics: {
      temperature: string;
      feelsLike: string;
      wind: string;
      precipitation: string;
      snowDepth: string;
      slopesOpen: string;
      roadState: string;
      chainsRequired: string;
      chainsNotRequired: string;
      visibility: string;
      advisory: string;
      yes: string;
      no: string;
    };
  };
  content: {
    guidesTitle: string;
    guidesSubtitle: string;
    guidesEyebrow: string;
    featuredHeading: string;
    featuredSubtitle: string;
    viewAllGuides: string;
    allCategories: string;
    allTags: string;
    categoriesLabel: string;
    tagsLabel: string;
    clearFilters: string;
    showMore: string;
    showLess: string;
    emptyTitle: string;
    emptyDetail: string;
    unavailableTitle: string;
    unavailableDetail: string;
    backToGuides: string;
    relatedHeading: string;
    publishedOnLabel: string;
    updatedOnLabel: string;
    readingTimeSuffix: string;
    categoryEyebrow: string;
    tagEyebrow: string;
    fallbackLocaleBannerTitle: string;
    fallbackLocaleBannerDetail: string;
    pagination: {
      previous: string;
      next: string;
      pageOf: string;
      navLabel: string;
    };
    breadcrumbs: {
      home: string;
      guides: string;
      categories: string;
      tags: string;
    };
    portalExploreHeading: string;
    portalExploreSubtitle: string;
    comingSoonBadge: string;
  };
  seo: {
    homeTitle: string;
    homeDescription: string;
    conditionsTitle: string;
    conditionsDescription: string;
    guidesTitle: string;
    guidesDescription: string;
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
    searchPlaceholder: 'Căutare',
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
    chapterNote:
      'Informații locale actualizate din Borșa și Munții Rodnei — condiții alpine, ghiduri turistice și repere comunitare.',
  },
  atmosphere: {
    photoCreditPrefix: 'Foto',
    devOverrideBadge: 'Previzualizare atmosferă',
    weathers: {
      clear: 'Senin',
      cloudy: 'Înnorat',
      rain: 'Ploaie',
      snow: 'Ninsoare',
      fog_mist: 'Ceață alpină',
      storm: 'Furtună',
    },
    timesOfDay: {
      dawn: 'Răsărit',
      day: 'Zi',
      dusk: 'Apus',
      night: 'Noapte',
    },
    seasons: {
      winter: 'Iarnă',
      spring: 'Primăvară',
      summer: 'Vară',
      autumn: 'Toamnă',
    },
  },
  conditions: {
    pageTitle: 'Condiții Live Borșa',
    pageSubtitle:
      'Starea actualizată în timp real pentru Pasul Prislop (DN18), Pârtia Olimpică și vremea din Munții Rodnei.',
    pageEyebrow: 'Monitorizare alpină · Europe/Bucharest',
    viewAllLink: 'Toate condițiile live',
    staleBadge: 'Date din cache',
    manualOverrideBadge: 'Actualizare manuală admin',
    overrideReasonLabel: 'Notă operator',
    updatedAtLabel: 'Actualizat',
    expiresAtLabel: 'Valabil până la',
    timezoneLabel: 'Ora României (Europe/Bucharest)',
    unavailableTitle: 'Condițiile live sunt temporar indisponibile',
    unavailableDetail:
      'Nu am putut prelua datele de la serverul meteo și rutier. Încearcă din nou în câteva momente.',
    status: {
      open: 'DESCHIS',
      caution: 'ATENȚIE',
      closed: 'ÎNCHIS',
    },
    severity: {
      normal: 'Normal',
      advisory: 'Informare',
      warning: 'Atenționare',
      critical: 'Critic',
    },
    kinds: {
      road_prislop: {
        title: 'PASUL PRISLOP (DN18)',
        shortTitle: 'PASUL PRISLOP',
        openLabel: 'DESCHIS',
        cautionLabel: 'ATENȚIE',
        closedLabel: 'ÎNCHIS',
      },
      snow: {
        title: 'PÂRTIA OLIMPICĂ',
        shortTitle: 'PÂRTIA OLIMPICĂ',
        openLabel: 'DESCHISĂ',
        cautionLabel: 'PARȚIAL',
        closedLabel: 'ÎNCHISĂ',
      },
      weather: {
        title: 'VREME LIVE',
        shortTitle: 'VREME LIVE',
        openLabel: 'STABILĂ',
        cautionLabel: 'ATENȚIE',
        closedLabel: 'ALERTĂ',
      },
    },
    metrics: {
      temperature: 'Temperatură',
      feelsLike: 'Resimțită',
      wind: 'Vânt',
      precipitation: 'Precipitații',
      snowDepth: 'Strat zăpadă',
      slopesOpen: 'Pârtii deschise',
      roadState: 'Stare drum',
      chainsRequired: 'Lanțuri antiderapante necesare',
      chainsNotRequired: 'Carosabil practicabil',
      visibility: 'Vizibilitate',
      advisory: 'Recomandare',
      yes: 'Da',
      no: 'Nu',
    },
  },
  content: {
    guidesTitle: 'Ghid Turistic & Articole',
    guidesSubtitle:
      'Trasee în Munții Rodnei, sfaturi de sezon, tradiții maramureșene și repere locale din Borșa.',
    guidesEyebrow: 'Editorial Borșa.ro',
    featuredHeading: 'Ghiduri & Povești din Borșa',
    featuredSubtitle: 'Articole publicate și trasee recomandate de comunitatea locală.',
    viewAllGuides: 'Vezi toate articolele',
    allCategories: 'Toate categoriile',
    allTags: 'Toate etichetele',
    categoriesLabel: 'Categorii',
    tagsLabel: 'Etichete',
    clearFilters: 'Resetează filtrele',
    showMore: 'Încarcă mai multe',
    showLess: 'Arată mai puține',
    emptyTitle: 'Nu există articole publicate pentru această selecție',
    emptyDetail: 'Încearcă o altă categorie, o altă etichetă sau revino curând pentru ghiduri noi.',
    unavailableTitle: 'Conținutul editorial este temporar indisponibil',
    unavailableDetail: 'Nu am putut încărca articolele în acest moment. Reîncearcă mai târziu.',
    backToGuides: 'Înapoi la Ghid Turistic',
    relatedHeading: 'Articole similare',
    publishedOnLabel: 'Publicat',
    updatedOnLabel: 'Actualizat',
    readingTimeSuffix: 'min citire',
    categoryEyebrow: 'Categorie',
    tagEyebrow: 'Etichetă',
    fallbackLocaleBannerTitle: 'Articol afișat în limba română',
    fallbackLocaleBannerDetail:
      'Traducerea acestui articol nu este încă disponibilă; afișăm versiunea originală în română.',
    pagination: {
      previous: 'Înapoi',
      next: 'Înainte',
      pageOf: 'Pagina',
      navLabel: 'Paginare articole',
    },
    breadcrumbs: {
      home: 'Acasă',
      guides: 'Ghid Turistic',
      categories: 'Categorii',
      tags: 'Etichete',
    },
    portalExploreHeading: 'Descoperă Borșa',
    portalExploreSubtitle: 'Repere alpine, servicii locale și viață comunitară în Maramureș.',
    comingSoonBadge: 'În curând',
  },
  seo: {
    homeTitle: 'BORȘA.RO — Trăiește Muntele | Condiții Live & Ghid Turistic',
    homeDescription:
      'Portalul digital al orașului Borșa, Maramureș: condiții live pe Pasul Prislop și Pârtia Olimpică, vremea în Munții Rodnei și ghiduri turistice.',
    conditionsTitle: 'Condiții Live Borșa — Pasul Prislop, Pârtia Olimpică & Vreme',
    conditionsDescription:
      'Verifică în timp real starea drumului DN18 Pasul Prislop, stratul de zăpadă de pe Pârtia Olimpică și prognoza meteo live în Borșa.',
    guidesTitle: 'Ghid Turistic & Articole din Borșa, Maramureș',
    guidesDescription:
      'Trasee montane spre Pietrosul Rodnei și Cascada Cailor, ghiduri de iarnă și articole despre Borșa.',
  },
};
