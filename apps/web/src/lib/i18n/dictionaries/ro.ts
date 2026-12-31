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
    dashboard: string;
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
  directory: {
    eyebrow: string;
    title: string;
    subtitle: string;
    filtersLabel: string;
    categoriesLabel: string;
    allTypes: string;
    featuredOnly: string;
    verifiedOnly: string;
    clearFilters: string;
    clearBounds: string;
    activeBoundsNotice: string;
    searchThisArea: string;
    listViewLabel: string;
    mapViewLabel: string;
    viewToggleLabel: string;
    featuredBadge: string;
    verifiedBadge: string;
    claimedBadge: string;
    noCoordinatesLabel: string;
    resultsCountLabel: string;
    emptyTitle: string;
    emptyDetail: string;
    unavailableTitle: string;
    unavailableDetail: string;
    backToDirectory: string;
    mapPopupCta: string;
    mapUnavailableTitle: string;
    mapUnavailableDetail: string;
    mapRegionLabel: string;
    openInMapsLabel: string;
    openInOsmLabel: string;
    locationContactHeading: string;
    aboutHeading: string;
    placeLinkedLabel: string;
    elevationSuffix: string;
    phoneLabel: string;
    emailLabel: string;
    websiteLabel: string;
    priceTierLabel: string;
    fallbackLocaleBannerTitle: string;
    fallbackLocaleBannerDetail: string;
    paginationNavLabel: string;
    breadcrumbs: {
      home: string;
      directory: string;
    };
    businessTypes: {
      accommodation: string;
      restaurant: string;
      cafe: string;
      producer: string;
      rental: string;
      tour_guide: string;
      shop: string;
      wellness: string;
      service: string;
      other: string;
    };
    openingHours: {
      heading: string;
      timezoneNote: string;
      openNow: string;
      closedNow: string;
      unspecified: string;
      open24h: string;
      closedDay: string;
      closesAtPrefix: string;
      opensAtPrefix: string;
      todayBadge: string;
      days: {
        mon: string;
        tue: string;
        wed: string;
        thu: string;
        fri: string;
        sat: string;
        sun: string;
      };
    };
    claim: {
      heading: string;
      description: string;
      alreadyOwnedTitle: string;
      alreadyOwnedDetail: string;
      signInPrompt: string;
      signInCta: string;
      evidenceLabel: string;
      evidencePlaceholder: string;
      evidenceHint: string;
      evidenceMinLengthError: string;
      submitCta: string;
      submittingCta: string;
      submitSuccessTitle: string;
      submitSuccessDetail: string;
      withdrawCta: string;
      withdrawingCta: string;
      withdrawSuccess: string;
      existingClaimLabel: string;
      reviewNoteLabel: string;
      requestIdLabel: string;
      rateLimitPrefix: string;
      rateLimitSecondsSuffix: string;
      statuses: {
        pending: string;
        approved: string;
        rejected: string;
        withdrawn: string;
      };
    };
  };
  events: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tabWeekend: string;
    tabUpcoming: string;
    weekendTimezoneNote: string;
    categoriesLabel: string;
    allCategories: string;
    featuredOnly: string;
    fromLabel: string;
    toLabel: string;
    applyDatesCta: string;
    clearFilters: string;
    featuredBadge: string;
    allDayLabel: string;
    emptyWeekendTitle: string;
    emptyWeekendDetail: string;
    emptyUpcomingTitle: string;
    emptyUpcomingDetail: string;
    unavailableTitle: string;
    unavailableDetail: string;
    backToEvents: string;
    scheduleHeading: string;
    whenLabel: string;
    venueLabel: string;
    timezoneLabel: string;
    ticketsCta: string;
    addToCalendarCta: string;
    aboutHeading: string;
    fallbackLocaleBannerTitle: string;
    fallbackLocaleBannerDetail: string;
    paginationNavLabel: string;
    homeWeekendHeading: string;
    homeWeekendSubtitle: string;
    viewAllEvents: string;
    breadcrumbs: {
      home: string;
      events: string;
    };
    categories: {
      festival: string;
      concert: string;
      sport: string;
      cultural: string;
      market: string;
      community: string;
      guided_tour: string;
      other: string;
    };
    statuses: {
      draft: string;
      published: string;
      cancelled: string;
      archived: string;
    };
  };
  seo: {
    homeTitle: string;
    homeDescription: string;
    conditionsTitle: string;
    conditionsDescription: string;
    guidesTitle: string;
    guidesDescription: string;
    directoryTitle: string;
    directoryDescription: string;
    eventsTitle: string;
    eventsDescription: string;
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
    dashboard: 'Panou',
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
  directory: {
    eyebrow: 'Director Local Borșa',
    title: 'Firme & Servicii în Borșa',
    subtitle:
      'Pensiuni, restaurante, închirieri de schi, ghizi montani și producători locali verificați din Borșa și împrejurimi.',
    filtersLabel: 'Filtre director',
    categoriesLabel: 'Tip activitate',
    allTypes: 'Toate',
    featuredOnly: 'Recomandate',
    verifiedOnly: 'Verificate',
    clearFilters: 'Resetează filtrele',
    clearBounds: 'Resetează zona hărții',
    activeBoundsNotice: 'Filtrat după zona selectată pe hartă',
    searchThisArea: 'Caută în această zonă',
    listViewLabel: 'Listă',
    mapViewLabel: 'Hartă',
    viewToggleLabel: 'Comută între listă și hartă',
    featuredBadge: 'Recomandat',
    verifiedBadge: 'Verificat',
    claimedBadge: 'Administrat de proprietar',
    noCoordinatesLabel: 'Adresă fără coordonate pe hartă',
    resultsCountLabel: 'rezultate',
    emptyTitle: 'Nicio firmă găsită pentru această selecție',
    emptyDetail:
      'Încearcă un alt tip de activitate, extinde zona de pe hartă sau resetează filtrele.',
    unavailableTitle: 'Directorul local este temporar indisponibil',
    unavailableDetail: 'Nu am putut încărca firmele în acest moment. Reîncearcă mai târziu.',
    backToDirectory: 'Înapoi la Firme & Servicii',
    mapPopupCta: 'Vezi detalii',
    mapUnavailableTitle: 'Harta nu a putut fi încărcată',
    mapUnavailableDetail: 'Verifică conexiunea sau folosește lista de firme de alături.',
    mapRegionLabel: 'Harta interactivă a firmelor din Borșa',
    openInMapsLabel: 'Deschide în Google Maps',
    openInOsmLabel: 'Deschide în OpenStreetMap',
    locationContactHeading: 'Locație & Contact',
    aboutHeading: 'Despre',
    placeLinkedLabel: 'Zonă / Reper asociat',
    elevationSuffix: 'm altitudine',
    phoneLabel: 'Telefon',
    emailLabel: 'Email',
    websiteLabel: 'Website',
    priceTierLabel: 'Nivel preț',
    fallbackLocaleBannerTitle: 'Descriere afișată în limba română',
    fallbackLocaleBannerDetail:
      'Traducerea acestei fișe nu este încă disponibilă; afișăm versiunea originală în română.',
    paginationNavLabel: 'Paginare firme',
    breadcrumbs: {
      home: 'Acasă',
      directory: 'Firme & Servicii',
    },
    businessTypes: {
      accommodation: 'Cazare & Pensiuni',
      restaurant: 'Restaurante',
      cafe: 'Cafenele',
      producer: 'Producători locali',
      rental: 'Închirieri echipament',
      tour_guide: 'Ghizi montani',
      shop: 'Magazine',
      wellness: 'Wellness & Spa',
      service: 'Servicii',
      other: 'Altele',
    },
    openingHours: {
      heading: 'Program de funcționare',
      timezoneNote: 'Ora locală Borșa (Europe/Bucharest)',
      openNow: 'Deschis acum',
      closedNow: 'Închis',
      unspecified: 'Program nespecificat',
      open24h: 'Deschis non-stop (00:00 – 24:00)',
      closedDay: 'Închis',
      closesAtPrefix: 'Închide la',
      opensAtPrefix: 'Deschide la',
      todayBadge: 'Astăzi',
      days: {
        mon: 'Luni',
        tue: 'Marți',
        wed: 'Miercuri',
        thu: 'Joi',
        fri: 'Vineri',
        sat: 'Sâmbătă',
        sun: 'Duminică',
      },
    },
    claim: {
      heading: 'Revendică această firmă',
      description:
        'Ești proprietarul sau administratorul acestei afaceri? Trimite o cerere de revendicare pentru a gestiona datele și programul.',
      alreadyOwnedTitle: 'Listing administrat',
      alreadyOwnedDetail: 'Această firmă este deja asociată unui cont verificat de proprietar.',
      signInPrompt:
        'Autentifică-te în contul tău Borșa.ro pentru a trimite o cerere de revendicare.',
      signInCta: 'Autentifică-te pentru a revendica',
      evidenceLabel: 'Notă justificativă (CUI, funcție, date de contact)',
      evidencePlaceholder:
        'Ex: Sunt administratorul pensiunii, CUI RO12345678, telefon de contact verificabil...',
      evidenceHint: 'Minim 10 caractere. Cererea va fi verificată de un moderator.',
      evidenceMinLengthError: 'Nota justificativă trebuie să conțină cel puțin 10 caractere.',
      submitCta: 'Trimite cererea de revendicare',
      submittingCta: 'Se trimite...',
      submitSuccessTitle: 'Cererea de revendicare a fost trimisă',
      submitSuccessDetail:
        'Echipa de moderare va verifica datele transmise și te va notifica după aprobare.',
      withdrawCta: 'Retrage cererea',
      withdrawingCta: 'Se retrage...',
      withdrawSuccess: 'Cererea de revendicare a fost retrasă.',
      existingClaimLabel: 'Cererea ta curentă',
      reviewNoteLabel: 'Notă moderator',
      requestIdLabel: 'ID cerere',
      rateLimitPrefix: 'Prea multe cereri. Reîncearcă în',
      rateLimitSecondsSuffix: 'secunde.',
      statuses: {
        pending: 'În așteptare',
        approved: 'Aprobată',
        rejected: 'Respinsă',
        withdrawn: 'Retrasă',
      },
    },
  },
  events: {
    eyebrow: 'Calendar Local Borșa',
    title: 'Evenimente în Borșa',
    subtitle:
      'Festivaluri, concerte, competiții alpine, târguri locale și ture ghidate în Munții Rodnei.',
    tabWeekend: 'Acest weekend',
    tabUpcoming: 'Toate viitoare',
    weekendTimezoneNote: 'Weekend calculat pe fusul orar al României (Europe/Bucharest)',
    categoriesLabel: 'Categorie',
    allCategories: 'Toate categoriile',
    featuredOnly: 'Recomandate',
    fromLabel: 'De la data',
    toLabel: 'Până la data',
    applyDatesCta: 'Aplică',
    clearFilters: 'Resetează filtrele',
    featuredBadge: 'Recomandat',
    allDayLabel: 'Toată ziua',
    emptyWeekendTitle: 'Niciun eveniment programat în acest weekend',
    emptyWeekendDetail:
      'Consultă toate evenimentele viitoare sau revino curând pentru noutăți din Borșa.',
    emptyUpcomingTitle: 'Niciun eveniment găsit pentru această selecție',
    emptyUpcomingDetail: 'Încearcă o altă categorie sau ajustează intervalul de date.',
    unavailableTitle: 'Calendarul de evenimente este temporar indisponibil',
    unavailableDetail: 'Nu am putut încărca evenimentele în acest moment. Reîncearcă mai târziu.',
    backToEvents: 'Înapoi la Evenimente',
    scheduleHeading: 'Program & Locație',
    whenLabel: 'Când',
    venueLabel: 'Locație',
    timezoneLabel: 'Fus orar: Europe/Bucharest',
    ticketsCta: 'Bilete / Detalii oficiale',
    addToCalendarCta: 'Adaugă în calendar (.ics)',
    aboutHeading: 'Detalii eveniment',
    fallbackLocaleBannerTitle: 'Eveniment afișat în limba română',
    fallbackLocaleBannerDetail:
      'Traducerea acestui eveniment nu este încă disponibilă; afișăm versiunea originală în română.',
    paginationNavLabel: 'Paginare evenimente',
    homeWeekendHeading: 'În acest weekend în Borșa',
    homeWeekendSubtitle:
      'Evenimente și activități locale selectate pentru acest final de săptămână.',
    viewAllEvents: 'Vezi calendarul complet',
    breadcrumbs: {
      home: 'Acasă',
      events: 'Evenimente',
    },
    categories: {
      festival: 'Festival',
      concert: 'Concert',
      sport: 'Sport & Schi',
      cultural: 'Cultural',
      market: 'Târg local',
      community: 'Comunitate',
      guided_tour: 'Tur ghidat',
      other: 'Altele',
    },
    statuses: {
      draft: 'Ciornă',
      published: 'Confirmat',
      cancelled: 'Anulat',
      archived: 'Arhivat',
    },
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
    directoryTitle: 'Firme, Cazare & Servicii în Borșa, Maramureș',
    directoryDescription:
      'Descoperă pensiuni, restaurante, închirieri de schi, ghizi montani și servicii locale verificate din Borșa cu hartă interactivă și program live.',
    eventsTitle: 'Evenimente în Borșa — Acest Weekend & Calendar Local',
    eventsDescription:
      'Află ce se întâmplă în acest weekend în Borșa: festivaluri, competiții alpine, târguri tradiționale și ture ghidate în Munții Rodnei.',
  },
};
