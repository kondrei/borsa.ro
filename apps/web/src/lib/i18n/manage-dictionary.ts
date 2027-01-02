import type {
  ArticleStatus,
  BusinessStatus,
  BusinessType,
  ContentLocale,
  EventCategory,
  EventStatus,
  PlaceCategory,
} from '@borsa/shared';

export interface ManageConfirmDeleteLabels {
  readonly title: string;
  readonly description: string;
  readonly confirmCta: string;
  readonly deletingCta: string;
  readonly cancelCta: string;
}

export interface ManagePaginationLabels {
  readonly previous: string;
  readonly next: string;
  readonly pageOf: string;
  readonly totalItems: string;
}

export interface ManageBusinessesListLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly createCta: string;
  readonly searchPlaceholder: string;
  readonly filterStatusLabel: string;
  readonly filterTypeLabel: string;
  readonly filterFeaturedLabel: string;
  readonly filterVerifiedLabel: string;
  readonly allFilter: string;
  readonly yesLabel: string;
  readonly noLabel: string;
  readonly refreshCta: string;
  readonly loading: string;
  readonly empty: string;
  readonly colName: string;
  readonly colType: string;
  readonly colStatus: string;
  readonly colFlags: string;
  readonly colActions: string;
  readonly featuredBadge: string;
  readonly verifiedBadge: string;
  readonly editCta: string;
  readonly viewPublicCta: string;
  readonly deleteCta: string;
  readonly deletedNotice: string;
  readonly statuses: Record<BusinessStatus, string>;
  readonly types: Record<BusinessType, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly pagination: ManagePaginationLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageBusinessFormLabels {
  readonly createTitle: string;
  readonly editTitle: string;
  readonly backCta: string;
  readonly viewPublicCta: string;
  readonly loading: string;
  readonly saveCta: string;
  readonly savingCta: string;
  readonly createCta: string;
  readonly creatingCta: string;
  readonly savedNotice: string;
  readonly createdNotice: string;
  readonly statusUpdatedNotice: string;
  readonly moderationUpdatedNotice: string;
  readonly basicSectionTitle: string;
  readonly contactSectionTitle: string;
  readonly translationsSectionTitle: string;
  readonly translationsHint: string;
  readonly mediaSectionTitle: string;
  readonly statusSectionTitle: string;
  readonly moderationSectionTitle: string;
  readonly dangerSectionTitle: string;
  readonly slugLabel: string;
  readonly slugPlaceholder: string;
  readonly slugAutoHint: string;
  readonly businessTypeLabel: string;
  readonly placeLabel: string;
  readonly placeNoneOption: string;
  readonly addressLabel: string;
  readonly addressPlaceholder: string;
  readonly latitudeLabel: string;
  readonly latitudePlaceholder: string;
  readonly longitudeLabel: string;
  readonly longitudePlaceholder: string;
  readonly phoneLabel: string;
  readonly phonePlaceholder: string;
  readonly emailLabel: string;
  readonly emailPlaceholder: string;
  readonly websiteLabel: string;
  readonly websitePlaceholder: string;
  readonly priceTierLabel: string;
  readonly priceTierNone: string;
  readonly localeTabs: Record<ContentLocale, string>;
  readonly nameLabel: string;
  readonly namePlaceholder: string;
  readonly shortDescriptionLabel: string;
  readonly shortDescriptionPlaceholder: string;
  readonly descriptionLabel: string;
  readonly descriptionPlaceholder: string;
  readonly seoTitleLabel: string;
  readonly seoTitlePlaceholder: string;
  readonly seoDescriptionLabel: string;
  readonly seoDescriptionPlaceholder: string;
  readonly currentStatusLabel: string;
  readonly transitionToLabel: string;
  readonly noTransitionsAvailable: string;
  readonly isFeaturedLabel: string;
  readonly isVerifiedLabel: string;
  readonly ownerIdLabel: string;
  readonly ownerIdPlaceholder: string;
  readonly ownerSearchPlaceholder: string;
  readonly ownerSearchClearCta: string;
  readonly ownerSearchEmpty: string;
  readonly saveModerationCta: string;
  readonly deleteCta: string;
  readonly statuses: Record<BusinessStatus, string>;
  readonly types: Record<BusinessType, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManagePlacesListLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly createCta: string;
  readonly searchPlaceholder: string;
  readonly filterCategoryLabel: string;
  readonly filterPublishedLabel: string;
  readonly allFilter: string;
  readonly publishedLabel: string;
  readonly unpublishedLabel: string;
  readonly refreshCta: string;
  readonly loading: string;
  readonly empty: string;
  readonly colName: string;
  readonly colCategory: string;
  readonly colCoordinates: string;
  readonly colStatus: string;
  readonly colActions: string;
  readonly editCta: string;
  readonly deleteCta: string;
  readonly deletedNotice: string;
  readonly categories: Record<PlaceCategory, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly pagination: ManagePaginationLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManagePlaceFormLabels {
  readonly createTitle: string;
  readonly editTitle: string;
  readonly backCta: string;
  readonly loading: string;
  readonly saveCta: string;
  readonly savingCta: string;
  readonly createCta: string;
  readonly creatingCta: string;
  readonly savedNotice: string;
  readonly createdNotice: string;
  readonly detailsSectionTitle: string;
  readonly coordinatesSectionTitle: string;
  readonly coordinatesHint: string;
  readonly mapLoadingLabel: string;
  readonly mediaSectionTitle: string;
  readonly dangerSectionTitle: string;
  readonly slugLabel: string;
  readonly categoryLabel: string;
  readonly isPublishedLabel: string;
  readonly nameRoLabel: string;
  readonly nameEnLabel: string;
  readonly nameItLabel: string;
  readonly descriptionRoLabel: string;
  readonly descriptionEnLabel: string;
  readonly descriptionItLabel: string;
  readonly addressLabel: string;
  readonly elevationLabel: string;
  readonly latitudeLabel: string;
  readonly longitudeLabel: string;
  readonly resetBorsaCenterCta: string;
  readonly deleteCta: string;
  readonly categories: Record<PlaceCategory, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageArticlesListLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly createCta: string;
  readonly taxonomiesCta: string;
  readonly searchPlaceholder: string;
  readonly filterStatusLabel: string;
  readonly filterCategoryLabel: string;
  readonly filterTagLabel: string;
  readonly allFilter: string;
  readonly refreshCta: string;
  readonly loading: string;
  readonly empty: string;
  readonly colTitle: string;
  readonly colCategory: string;
  readonly colStatus: string;
  readonly colUpdated: string;
  readonly colActions: string;
  readonly noCategoryLabel: string;
  readonly editCta: string;
  readonly viewPublicCta: string;
  readonly deleteCta: string;
  readonly deletedNotice: string;
  readonly statuses: Record<ArticleStatus, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly pagination: ManagePaginationLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageArticleFormLabels {
  readonly createTitle: string;
  readonly editTitle: string;
  readonly backCta: string;
  readonly viewPublicCta: string;
  readonly loading: string;
  readonly saveCta: string;
  readonly savingCta: string;
  readonly createCta: string;
  readonly creatingCta: string;
  readonly savedNotice: string;
  readonly createdNotice: string;
  readonly statusUpdatedNotice: string;
  readonly metaSectionTitle: string;
  readonly translationsSectionTitle: string;
  readonly mediaSectionTitle: string;
  readonly statusSectionTitle: string;
  readonly dangerSectionTitle: string;
  readonly slugLabel: string;
  readonly slugRedirectNotice: string;
  readonly categoryLabel: string;
  readonly categoryNoneOption: string;
  readonly tagsLabel: string;
  readonly noTagsAvailable: string;
  readonly localeTabs: Record<ContentLocale, string>;
  readonly titleLabel: string;
  readonly excerptLabel: string;
  readonly bodyLabel: string;
  readonly seoTitleLabel: string;
  readonly seoDescriptionLabel: string;
  readonly editModeTab: string;
  readonly previewModeTab: string;
  readonly previewEmptyHint: string;
  readonly currentStatusLabel: string;
  readonly transitionToLabel: string;
  readonly noTransitionsAvailable: string;
  readonly deleteCta: string;
  readonly statuses: Record<ArticleStatus, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageTaxonomiesLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly backToArticlesCta: string;
  readonly categoriesTab: string;
  readonly tagsTab: string;
  readonly loading: string;
  readonly emptyCategories: string;
  readonly emptyTags: string;
  readonly createCategoryTitle: string;
  readonly editCategoryTitle: string;
  readonly createTagTitle: string;
  readonly editTagTitle: string;
  readonly slugLabel: string;
  readonly nameRoLabel: string;
  readonly nameEnLabel: string;
  readonly nameItLabel: string;
  readonly descriptionRoLabel: string;
  readonly sortOrderLabel: string;
  readonly tagNameLabel: string;
  readonly saveCta: string;
  readonly createCta: string;
  readonly cancelEditCta: string;
  readonly editCta: string;
  readonly deleteCta: string;
  readonly savedNotice: string;
  readonly deletedNotice: string;
  readonly confirmDeleteCategory: ManageConfirmDeleteLabels;
  readonly confirmDeleteTag: ManageConfirmDeleteLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageEventsListLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly createCta: string;
  readonly searchPlaceholder: string;
  readonly filterStatusLabel: string;
  readonly filterCategoryLabel: string;
  readonly filterTimeframeLabel: string;
  readonly timeframeAll: string;
  readonly timeframeUpcoming: string;
  readonly timeframePast: string;
  readonly allFilter: string;
  readonly refreshCta: string;
  readonly loading: string;
  readonly empty: string;
  readonly colTitle: string;
  readonly colSchedule: string;
  readonly colCategory: string;
  readonly colStatus: string;
  readonly colActions: string;
  readonly featuredBadge: string;
  readonly allDayBadge: string;
  readonly editCta: string;
  readonly viewPublicCta: string;
  readonly deleteCta: string;
  readonly deletedNotice: string;
  readonly statuses: Record<EventStatus, string>;
  readonly categories: Record<EventCategory, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly pagination: ManagePaginationLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageEventFormLabels {
  readonly createTitle: string;
  readonly editTitle: string;
  readonly backCta: string;
  readonly viewPublicCta: string;
  readonly loading: string;
  readonly saveCta: string;
  readonly savingCta: string;
  readonly createCta: string;
  readonly creatingCta: string;
  readonly savedNotice: string;
  readonly createdNotice: string;
  readonly statusUpdatedNotice: string;
  readonly scheduleSectionTitle: string;
  readonly scheduleTimezoneHint: string;
  readonly locationSectionTitle: string;
  readonly translationsSectionTitle: string;
  readonly mediaSectionTitle: string;
  readonly statusSectionTitle: string;
  readonly dangerSectionTitle: string;
  readonly slugLabel: string;
  readonly categoryLabel: string;
  readonly startsAtLabel: string;
  readonly endsAtLabel: string;
  readonly isAllDayLabel: string;
  readonly isFeaturedLabel: string;
  readonly placeLabel: string;
  readonly placeNoneOption: string;
  readonly venueNameLabel: string;
  readonly venueAddressLabel: string;
  readonly latitudeLabel: string;
  readonly longitudeLabel: string;
  readonly ticketUrlLabel: string;
  readonly localeTabs: Record<ContentLocale, string>;
  readonly titleLabel: string;
  readonly summaryLabel: string;
  readonly descriptionLabel: string;
  readonly venueNoteLabel: string;
  readonly currentStatusLabel: string;
  readonly transitionToLabel: string;
  readonly noTransitionsAvailable: string;
  readonly deleteCta: string;
  readonly statuses: Record<EventStatus, string>;
  readonly categories: Record<EventCategory, string>;
  readonly confirmDelete: ManageConfirmDeleteLabels;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ManageSubnavLabels {
  readonly ariaLabel: string;
  readonly businessesTab: string;
  readonly placesTab: string;
  readonly articlesTab: string;
  readonly taxonomiesTab: string;
  readonly eventsTab: string;
}

export interface ManageDictionary {
  readonly subnav: ManageSubnavLabels;
  readonly businessesList: ManageBusinessesListLabels;
  readonly businessForm: ManageBusinessFormLabels;
  readonly placesList: ManagePlacesListLabels;
  readonly placeForm: ManagePlaceFormLabels;
  readonly articlesList: ManageArticlesListLabels;
  readonly articleForm: ManageArticleFormLabels;
  readonly taxonomies: ManageTaxonomiesLabels;
  readonly eventsList: ManageEventsListLabels;
  readonly eventForm: ManageEventFormLabels;
}

const LOCALE_TABS_RO: Record<ContentLocale, string> = {
  ro: 'Română (RO)*',
  en: 'Engleză (EN)',
  it: 'Italiană (IT)',
};

const LOCALE_TABS_EN: Record<ContentLocale, string> = {
  ro: 'Romanian (RO)*',
  en: 'English (EN)',
  it: 'Italian (IT)',
};

const LOCALE_TABS_IT: Record<ContentLocale, string> = {
  ro: 'Rumeno (RO)*',
  en: 'Inglese (EN)',
  it: 'Italiano (IT)',
};

const BUSINESS_STATUSES_RO: Record<BusinessStatus, string> = {
  draft: 'Ciornă',
  published: 'Publicat',
  suspended: 'Suspendat',
  archived: 'Arhivat',
};

const BUSINESS_STATUSES_EN: Record<BusinessStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  suspended: 'Suspended',
  archived: 'Archived',
};

const BUSINESS_STATUSES_IT: Record<BusinessStatus, string> = {
  draft: 'Bozza',
  published: 'Pubblicato',
  suspended: 'Sospeso',
  archived: 'Archiviato',
};

const BUSINESS_TYPES_RO: Record<BusinessType, string> = {
  accommodation: 'Cazare',
  restaurant: 'Restaurant',
  cafe: 'Cafenea',
  producer: 'Producător local',
  rental: 'Închirieri',
  tour_guide: 'Ghid turistic',
  shop: 'Magazin',
  wellness: 'Wellness & Spa',
  service: 'Servicii',
  other: 'Altele',
};

const BUSINESS_TYPES_EN: Record<BusinessType, string> = {
  accommodation: 'Accommodation',
  restaurant: 'Restaurant',
  cafe: 'Café',
  producer: 'Local producer',
  rental: 'Rentals',
  tour_guide: 'Tour guide',
  shop: 'Shop',
  wellness: 'Wellness & Spa',
  service: 'Services',
  other: 'Other',
};

const BUSINESS_TYPES_IT: Record<BusinessType, string> = {
  accommodation: 'Alloggio',
  restaurant: 'Ristorante',
  cafe: 'Caffetteria',
  producer: 'Produttore locale',
  rental: 'Noleggio',
  tour_guide: 'Guida turistica',
  shop: 'Negozio',
  wellness: 'Wellness & Spa',
  service: 'Servizi',
  other: 'Altro',
};

const PLACE_CATEGORIES_RO: Record<PlaceCategory, string> = {
  trail: 'Traseu montan',
  attraction: 'Atracție',
  nature: 'Natură',
  ski: 'Schi & Pârtii',
  transport: 'Transport',
  landmark: 'Obiectiv',
  service: 'Servicii publice',
  other: 'Altele',
};

const PLACE_CATEGORIES_EN: Record<PlaceCategory, string> = {
  trail: 'Mountain trail',
  attraction: 'Attraction',
  nature: 'Nature',
  ski: 'Ski & Slopes',
  transport: 'Transport',
  landmark: 'Landmark',
  service: 'Public service',
  other: 'Other',
};

const PLACE_CATEGORIES_IT: Record<PlaceCategory, string> = {
  trail: 'Sentiero montano',
  attraction: 'Attrazione',
  nature: 'Natura',
  ski: 'Sci & Piste',
  transport: 'Trasporti',
  landmark: 'Punto di interesse',
  service: 'Servizi pubblici',
  other: 'Altro',
};

const ARTICLE_STATUSES_RO: Record<ArticleStatus, string> = {
  draft: 'Ciornă',
  published: 'Publicat',
  archived: 'Arhivat',
};

const ARTICLE_STATUSES_EN: Record<ArticleStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
};

const ARTICLE_STATUSES_IT: Record<ArticleStatus, string> = {
  draft: 'Bozza',
  published: 'Pubblicato',
  archived: 'Archiviato',
};

const EVENT_STATUSES_RO: Record<EventStatus, string> = {
  draft: 'Ciornă',
  published: 'Publicat',
  cancelled: 'Anulat',
  archived: 'Arhivat',
};

const EVENT_STATUSES_EN: Record<EventStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  cancelled: 'Cancelled',
  archived: 'Archived',
};

const EVENT_STATUSES_IT: Record<EventStatus, string> = {
  draft: 'Bozza',
  published: 'Pubblicato',
  cancelled: 'Annullato',
  archived: 'Archiviato',
};

const EVENT_CATEGORIES_RO: Record<EventCategory, string> = {
  festival: 'Festival',
  concert: 'Concert',
  sport: 'Sport',
  cultural: 'Cultural',
  market: 'Târg local',
  community: 'Comunitate',
  guided_tour: 'Tur ghidat',
  other: 'Altele',
};

const EVENT_CATEGORIES_EN: Record<EventCategory, string> = {
  festival: 'Festival',
  concert: 'Concert',
  sport: 'Sport',
  cultural: 'Cultural',
  market: 'Local market',
  community: 'Community',
  guided_tour: 'Guided tour',
  other: 'Other',
};

const EVENT_CATEGORIES_IT: Record<EventCategory, string> = {
  festival: 'Festival',
  concert: 'Concerto',
  sport: 'Sport',
  cultural: 'Culturale',
  market: 'Mercato locale',
  community: 'Comunità',
  guided_tour: 'Tour guidato',
  other: 'Altro',
};

const RO_MANAGE_DICTIONARY: ManageDictionary = {
  subnav: {
    ariaLabel: 'Navigare gestiune editorială și director',
    businessesTab: 'Afaceri',
    placesTab: 'Locuri & POI',
    articlesTab: 'Articole',
    taxonomiesTab: 'Categorii & Etichete',
    eventsTab: 'Evenimente',
  },
  businessesList: {
    title: 'Gestiune Afaceri & Servicii',
    subtitle: 'Creează, moderează, promovează și publică listările din directorul local Borșa.',
    createCta: 'Adaugă afacere',
    searchPlaceholder: 'Caută după nume, slug sau adresă…',
    filterStatusLabel: 'Status',
    filterTypeLabel: 'Tip afacere',
    filterFeaturedLabel: 'Recomandată',
    filterVerifiedLabel: 'Verificată',
    allFilter: 'Toate',
    yesLabel: 'Da',
    noLabel: 'Nu',
    refreshCta: 'Reîmprospătează',
    loading: 'Se încarcă listările…',
    empty: 'Nu există afaceri care să corespundă filtrelor selectate.',
    colName: 'Afacere',
    colType: 'Tip',
    colStatus: 'Status',
    colFlags: 'Marcaje',
    colActions: 'Acțiuni',
    featuredBadge: 'Recomandată',
    verifiedBadge: 'Verificată',
    editCta: 'Editează',
    viewPublicCta: 'Pagină publică',
    deleteCta: 'Șterge',
    deletedNotice: 'Listarea a fost ștearsă logic (arhivată).',
    statuses: BUSINESS_STATUSES_RO,
    types: BUSINESS_TYPES_RO,
    confirmDelete: {
      title: 'Ștergi această afacere?',
      description:
        'Listarea va fi eliminată din directorul public și marcată ca ștearsă logic. Acțiunea este înregistrată în jurnalul de audit.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    pagination: {
      previous: 'Înapoi',
      next: 'Înainte',
      pageOf: 'Pagina',
      totalItems: 'înregistrări',
    },
    genericError: 'Nu am putut încărca lista de afaceri.',
    requestIdLabel: 'ID cerere',
  },
  businessForm: {
    createTitle: 'Adaugă o afacere nouă',
    editTitle: 'Editează afacerea',
    backCta: 'Înapoi la afaceri',
    viewPublicCta: 'Vezi pagina publică',
    loading: 'Se încarcă datele afacerii…',
    saveCta: 'Salvează modificările',
    savingCta: 'Se salvează…',
    createCta: 'Creează ciornă',
    creatingCta: 'Se creează…',
    savedNotice: 'Modificările afacerii au fost salvate.',
    createdNotice: 'Afacerea a fost creată ca ciornă.',
    statusUpdatedNotice: 'Statusul afacerii a fost actualizat.',
    moderationUpdatedNotice: 'Setările de moderare au fost actualizate.',
    basicSectionTitle: 'Identificare și localizare',
    contactSectionTitle: 'Date de contact și program',
    translationsSectionTitle: 'Traduceri (RO obligatoriu, EN / IT opțional)',
    translationsHint: 'Traducerea în limba română este obligatorie și servește ca rezervă.',
    mediaSectionTitle: 'Fotografie de copertă',
    statusSectionTitle: 'Tranziție status',
    moderationSectionTitle: 'Moderare și proprietar',
    dangerSectionTitle: 'Zonă periculoasă',
    slugLabel: 'Slug URL',
    slugPlaceholder: 'ex. pensiunea-rodna-borsa',
    slugAutoHint: 'Litere mici, cifre și cratime (ex. pensiunea-rodna-borsa).',
    businessTypeLabel: 'Tip afacere',
    placeLabel: 'Loc / POI asociat (opțional)',
    placeNoneOption: 'Fără loc asociat',
    addressLabel: 'Adresă',
    addressPlaceholder: 'ex. Str. Victoriei 42, Borșa, Maramureș',
    latitudeLabel: 'Latitudine (opțional)',
    latitudePlaceholder: 'ex. 47.6542',
    longitudeLabel: 'Longitudine (opțional)',
    longitudePlaceholder: 'ex. 24.6634',
    phoneLabel: 'Telefon',
    phonePlaceholder: 'ex. +40 740 123 456',
    emailLabel: 'Email',
    emailPlaceholder: 'ex. contact@pensiunea-rodna.ro',
    websiteLabel: 'Website',
    websitePlaceholder: 'ex. https://pensiunea-rodna.ro',
    priceTierLabel: 'Nivel de preț',
    priceTierNone: 'Nespecificat',
    localeTabs: LOCALE_TABS_RO,
    nameLabel: 'Denumire',
    namePlaceholder: 'ex. Pensiunea Rodna',
    shortDescriptionLabel: 'Descriere scurtă',
    shortDescriptionPlaceholder: 'ex. Cazare tradițională aproape de pârtia olimpică.',
    descriptionLabel: 'Descriere completă',
    descriptionPlaceholder:
      'ex. Pensiune familială cu vedere spre Munții Rodnei, mic dejun inclus și parcare privată…',
    seoTitleLabel: 'Titlu SEO',
    seoTitlePlaceholder: 'ex. Pensiunea Rodna Borșa — Cazare aproape de pârtie',
    seoDescriptionLabel: 'Descriere SEO',
    seoDescriptionPlaceholder:
      'ex. Rezervă direct la Pensiunea Rodna din Borșa, Maramureș. Camere spațioase și acces rapid la pârtie.',
    currentStatusLabel: 'Status curent',
    transitionToLabel: 'Treci în statusul:',
    noTransitionsAvailable: 'Nu există tranziții disponibile din acest status.',
    isFeaturedLabel: 'Recomandată (badge auriu)',
    isVerifiedLabel: 'Verificată de echipa Borșa.ro',
    ownerIdLabel: 'ID proprietar (opțional)',
    ownerIdPlaceholder: 'ID utilizator (ex. 12) sau gol',
    ownerSearchPlaceholder: 'Caută utilizator după nume sau email…',
    ownerSearchClearCta: 'Elimină proprietar',
    ownerSearchEmpty: 'Niciun utilizator găsit.',
    saveModerationCta: 'Salvează moderarea',
    deleteCta: 'Șterge afacerea',
    statuses: BUSINESS_STATUSES_RO,
    types: BUSINESS_TYPES_RO,
    confirmDelete: {
      title: 'Ștergi această afacere?',
      description:
        'Listarea va fi eliminată din directorul public și marcată ca ștearsă logic. Acțiunea este înregistrată în jurnalul de audit.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    genericError: 'A apărut o eroare la salvarea afacerii.',
    requestIdLabel: 'ID cerere',
  },
  placesList: {
    title: 'Gestiune Locuri & Puncte de Interes',
    subtitle: 'Administrează obiectivele turistice, traseele și coordonatele GPS din Borșa.',
    createCta: 'Adaugă loc / POI',
    searchPlaceholder: 'Caută după nume, slug sau adresă…',
    filterCategoryLabel: 'Categorie',
    filterPublishedLabel: 'Vizibilitate',
    allFilter: 'Toate',
    publishedLabel: 'Publicat',
    unpublishedLabel: 'Nepublicat',
    refreshCta: 'Reîmprospătează',
    loading: 'Se încarcă locurile…',
    empty: 'Nu există locuri care să corespundă filtrelor.',
    colName: 'Loc / POI',
    colCategory: 'Categorie',
    colCoordinates: 'Coordonate',
    colStatus: 'Vizibilitate',
    colActions: 'Acțiuni',
    editCta: 'Editează',
    deleteCta: 'Șterge',
    deletedNotice: 'Locul a fost șters logic.',
    categories: PLACE_CATEGORIES_RO,
    confirmDelete: {
      title: 'Ștergi acest loc / POI?',
      description:
        'Dacă locul este asociat unor afaceri sau evenimente active, serverul poate respinge ștergerea.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    pagination: {
      previous: 'Înapoi',
      next: 'Înainte',
      pageOf: 'Pagina',
      totalItems: 'locuri',
    },
    genericError: 'Nu am putut încărca lista de locuri.',
    requestIdLabel: 'ID cerere',
  },
  placeForm: {
    createTitle: 'Adaugă loc / POI nou',
    editTitle: 'Editează locul / POI',
    backCta: 'Înapoi la locuri',
    loading: 'Se încarcă locul…',
    saveCta: 'Salvează modificările',
    savingCta: 'Se salvează…',
    createCta: 'Creează locul',
    creatingCta: 'Se creează…',
    savedNotice: 'Modificările locului au fost salvate.',
    createdNotice: 'Locul a fost creat cu succes.',
    detailsSectionTitle: 'Detalii și traduceri',
    coordinatesSectionTitle: 'Coordonate GPS & Hartă interactivă',
    coordinatesHint: 'Fă clic pe hartă sau trage pin-ul pentru a poziționa exact obiectivul.',
    mapLoadingLabel: 'Se încarcă harta interactivă…',
    mediaSectionTitle: 'Fotografie de copertă',
    dangerSectionTitle: 'Zonă periculoasă',
    slugLabel: 'Slug URL',
    categoryLabel: 'Categorie',
    isPublishedLabel: 'Publicat (vizibil pe hartă)',
    nameRoLabel: 'Denumire (RO)*',
    nameEnLabel: 'Denumire (EN)',
    nameItLabel: 'Denumire (IT)',
    descriptionRoLabel: 'Descriere (RO)',
    descriptionEnLabel: 'Descriere (EN)',
    descriptionItLabel: 'Descriere (IT)',
    addressLabel: 'Adresă / Zonă',
    elevationLabel: 'Altitudine (m)',
    latitudeLabel: 'Latitudine',
    longitudeLabel: 'Longitudine',
    resetBorsaCenterCta: 'Centrează pe Borșa',
    deleteCta: 'Șterge locul',
    categories: PLACE_CATEGORIES_RO,
    confirmDelete: {
      title: 'Ștergi acest loc / POI?',
      description:
        'Locul va fi marcat ca șters logic. Dacă există referințe active, operațiunea poate returna un conflict.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    genericError: 'A apărut o eroare la salvarea locului.',
    requestIdLabel: 'ID cerere',
  },
  articlesList: {
    title: 'Gestiune Articole & Ghiduri',
    subtitle: 'Redactează, previzualizează și publică ghidurile editoriale pentru Borșa.',
    createCta: 'Articol nou',
    taxonomiesCta: 'Categorii & Etichete',
    searchPlaceholder: 'Caută după titlu sau slug…',
    filterStatusLabel: 'Status',
    filterCategoryLabel: 'Categorie',
    filterTagLabel: 'Etichetă',
    allFilter: 'Toate',
    refreshCta: 'Reîmprospătează',
    loading: 'Se încarcă articolele…',
    empty: 'Nu există articole care să corespundă filtrelor.',
    colTitle: 'Titlu',
    colCategory: 'Categorie',
    colStatus: 'Status',
    colUpdated: 'Actualizat',
    colActions: 'Acțiuni',
    noCategoryLabel: 'Fără categorie',
    editCta: 'Editează',
    viewPublicCta: 'Citește public',
    deleteCta: 'Șterge',
    deletedNotice: 'Articolul a fost șters logic.',
    statuses: ARTICLE_STATUSES_RO,
    confirmDelete: {
      title: 'Ștergi acest articol?',
      description: 'Articolul va fi marcat ca șters logic și retras din ghidul public.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    pagination: {
      previous: 'Înapoi',
      next: 'Înainte',
      pageOf: 'Pagina',
      totalItems: 'articole',
    },
    genericError: 'Nu am putut încărca lista de articole.',
    requestIdLabel: 'ID cerere',
  },
  articleForm: {
    createTitle: 'Articol nou',
    editTitle: 'Editează articolul',
    backCta: 'Înapoi la articole',
    viewPublicCta: 'Deschide articolul public',
    loading: 'Se încarcă articolul…',
    saveCta: 'Salvează modificările',
    savingCta: 'Se salvează…',
    createCta: 'Creează ciornă',
    creatingCta: 'Se creează…',
    savedNotice: 'Articolul a fost salvat.',
    createdNotice: 'Articolul a fost creat ca ciornă.',
    statusUpdatedNotice: 'Statusul articolului a fost actualizat.',
    metaSectionTitle: 'Metadate și taxonomie',
    translationsSectionTitle: 'Conținut și traduceri',
    mediaSectionTitle: 'Fotografie de copertă',
    statusSectionTitle: 'Publicare și arhivare',
    dangerSectionTitle: 'Zonă periculoasă',
    slugLabel: 'Slug URL',
    slugRedirectNotice:
      'Modificarea slug-ului unui articol publicat creează automat o redirecționare permanentă 301 din vechiul URL.',
    categoryLabel: 'Categorie',
    categoryNoneOption: 'Fără categorie',
    tagsLabel: 'Etichete',
    noTagsAvailable: 'Nu există etichete definite încă.',
    localeTabs: LOCALE_TABS_RO,
    titleLabel: 'Titlu',
    excerptLabel: 'Rezumat (opțional)',
    bodyLabel: 'Conținut (Markdown)',
    seoTitleLabel: 'Titlu SEO',
    seoDescriptionLabel: 'Descriere SEO',
    editModeTab: 'Editare',
    previewModeTab: 'Previzualizare sigură',
    previewEmptyHint: 'Introdu conținut Markdown pentru a vedea previzualizarea.',
    currentStatusLabel: 'Status curent',
    transitionToLabel: 'Treci în statusul:',
    noTransitionsAvailable: 'Articolele arhivate nu mai pot schimba statusul.',
    deleteCta: 'Șterge articolul',
    statuses: ARTICLE_STATUSES_RO,
    confirmDelete: {
      title: 'Ștergi acest articol?',
      description: 'Articolul va fi marcat ca șters logic și retras din ghidul public.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    genericError: 'A apărut o eroare la salvarea articolului.',
    requestIdLabel: 'ID cerere',
  },
  taxonomies: {
    title: 'Categorii & Etichete',
    subtitle: 'Organizează ghidurile editoriale prin categorii localizate și etichete tematice.',
    backToArticlesCta: 'Înapoi la articole',
    categoriesTab: 'Categorii',
    tagsTab: 'Etichete',
    loading: 'Se încarcă taxonomiile…',
    emptyCategories: 'Nu există categorii definite.',
    emptyTags: 'Nu există etichete definite.',
    createCategoryTitle: 'Adaugă categorie nouă',
    editCategoryTitle: 'Editează categoria',
    createTagTitle: 'Adaugă etichetă nouă',
    editTagTitle: 'Editează eticheta',
    slugLabel: 'Slug URL',
    nameRoLabel: 'Nume (RO)*',
    nameEnLabel: 'Nume (EN)',
    nameItLabel: 'Nume (IT)',
    descriptionRoLabel: 'Descriere (RO)',
    sortOrderLabel: 'Ordine afișare',
    tagNameLabel: 'Nume etichetă*',
    saveCta: 'Salvează',
    createCta: 'Creează',
    cancelEditCta: 'Renunță',
    editCta: 'Editează',
    deleteCta: 'Șterge',
    savedNotice: 'Modificările au fost salvate.',
    deletedNotice: 'Elementul a fost șters.',
    confirmDeleteCategory: {
      title: 'Ștergi această categorie?',
      description: 'Categoria va fi ștearsă logic. Articolele existente rămân păstrate.',
      confirmCta: 'Șterge categoria',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    confirmDeleteTag: {
      title: 'Ștergi această etichetă?',
      description: 'Eticheta va fi ștearsă logic și dezasociată de la filtrele publice.',
      confirmCta: 'Șterge eticheta',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    genericError: 'Operațiunea a eșuat.',
    requestIdLabel: 'ID cerere',
  },
  eventsList: {
    title: 'Gestiune Evenimente',
    subtitle:
      'Programează, publică și administrează evenimentele locale pe fusul Europe/Bucharest.',
    createCta: 'Eveniment nou',
    searchPlaceholder: 'Caută după titlu, slug sau locație…',
    filterStatusLabel: 'Status',
    filterCategoryLabel: 'Categorie',
    filterTimeframeLabel: 'Perioadă',
    timeframeAll: 'Toate',
    timeframeUpcoming: 'Viitoare',
    timeframePast: 'Trecute',
    allFilter: 'Toate',
    refreshCta: 'Reîmprospătează',
    loading: 'Se încarcă evenimentele…',
    empty: 'Nu există evenimente care să corespundă filtrelor.',
    colTitle: 'Eveniment',
    colSchedule: 'Program (Europe/Bucharest)',
    colCategory: 'Categorie',
    colStatus: 'Status',
    colActions: 'Acțiuni',
    featuredBadge: 'Recomandat',
    allDayBadge: 'Toată ziua',
    editCta: 'Editează',
    viewPublicCta: 'Pagină publică',
    deleteCta: 'Șterge',
    deletedNotice: 'Evenimentul a fost șters logic.',
    statuses: EVENT_STATUSES_RO,
    categories: EVENT_CATEGORIES_RO,
    confirmDelete: {
      title: 'Ștergi acest eveniment?',
      description: 'Evenimentul va fi eliminat din calendarul public și marcat ca șters logic.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    pagination: {
      previous: 'Înapoi',
      next: 'Înainte',
      pageOf: 'Pagina',
      totalItems: 'evenimente',
    },
    genericError: 'Nu am putut încărca lista de evenimente.',
    requestIdLabel: 'ID cerere',
  },
  eventForm: {
    createTitle: 'Eveniment nou',
    editTitle: 'Editează evenimentul',
    backCta: 'Înapoi la evenimente',
    viewPublicCta: 'Vezi pagina publică',
    loading: 'Se încarcă evenimentul…',
    saveCta: 'Salvează modificările',
    savingCta: 'Se salvează…',
    createCta: 'Creează ciornă',
    creatingCta: 'Se creează…',
    savedNotice: 'Evenimentul a fost salvat.',
    createdNotice: 'Evenimentul a fost creat ca ciornă.',
    statusUpdatedNotice: 'Statusul evenimentului a fost actualizat.',
    scheduleSectionTitle: 'Program și categorie',
    scheduleTimezoneHint: 'Orele sunt interpretate în fusul orar al României (Europe/Bucharest).',
    locationSectionTitle: 'Locație și bilete',
    translationsSectionTitle: 'Traduceri (RO obligatoriu, EN / IT opțional)',
    mediaSectionTitle: 'Fotografie de copertă',
    statusSectionTitle: 'Status eveniment',
    dangerSectionTitle: 'Zonă periculoasă',
    slugLabel: 'Slug URL',
    categoryLabel: 'Categorie',
    startsAtLabel: 'Începe la (Europe/Bucharest)',
    endsAtLabel: 'Se încheie la (Europe/Bucharest)',
    isAllDayLabel: 'Eveniment de o zi întreagă',
    isFeaturedLabel: 'Recomandat (badge auriu)',
    placeLabel: 'Loc / POI asociat (opțional)',
    placeNoneOption: 'Fără loc asociat',
    venueNameLabel: 'Denumire locație',
    venueAddressLabel: 'Adresă locație',
    latitudeLabel: 'Latitudine (opțional)',
    longitudeLabel: 'Longitudine (opțional)',
    ticketUrlLabel: 'Link bilete / înscriere',
    localeTabs: LOCALE_TABS_RO,
    titleLabel: 'Titlu',
    summaryLabel: 'Rezumat',
    descriptionLabel: 'Descriere completă',
    venueNoteLabel: 'Notă locație / acces',
    currentStatusLabel: 'Status curent',
    transitionToLabel: 'Treci în statusul:',
    noTransitionsAvailable: 'Evenimentele arhivate nu mai pot schimba statusul.',
    deleteCta: 'Șterge evenimentul',
    statuses: EVENT_STATUSES_RO,
    categories: EVENT_CATEGORIES_RO,
    confirmDelete: {
      title: 'Ștergi acest eveniment?',
      description: 'Evenimentul va fi eliminat din calendarul public și marcat ca șters logic.',
      confirmCta: 'Confirmă ștergerea',
      deletingCta: 'Se șterge…',
      cancelCta: 'Anulează',
    },
    genericError: 'A apărut o eroare la salvarea evenimentului.',
    requestIdLabel: 'ID cerere',
  },
};

const EN_MANAGE_DICTIONARY: ManageDictionary = {
  subnav: {
    ariaLabel: 'Editorial and directory management navigation',
    businessesTab: 'Businesses',
    placesTab: 'Places & POIs',
    articlesTab: 'Articles',
    taxonomiesTab: 'Categories & Tags',
    eventsTab: 'Events',
  },
  businessesList: {
    title: 'Business Listings Management',
    subtitle: 'Create, moderate, feature, and publish Borșa local directory listings.',
    createCta: 'Add business',
    searchPlaceholder: 'Search by name, slug, or address…',
    filterStatusLabel: 'Status',
    filterTypeLabel: 'Business type',
    filterFeaturedLabel: 'Featured',
    filterVerifiedLabel: 'Verified',
    allFilter: 'All',
    yesLabel: 'Yes',
    noLabel: 'No',
    refreshCta: 'Refresh',
    loading: 'Loading business listings…',
    empty: 'No business listings match the selected filters.',
    colName: 'Business',
    colType: 'Type',
    colStatus: 'Status',
    colFlags: 'Flags',
    colActions: 'Actions',
    featuredBadge: 'Featured',
    verifiedBadge: 'Verified',
    editCta: 'Edit',
    viewPublicCta: 'Public page',
    deleteCta: 'Delete',
    deletedNotice: 'Business listing soft-deleted.',
    statuses: BUSINESS_STATUSES_EN,
    types: BUSINESS_TYPES_EN,
    confirmDelete: {
      title: 'Delete this business listing?',
      description:
        'The listing will be removed from the public directory and soft-deleted. This action is recorded in the audit log.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    pagination: {
      previous: 'Previous',
      next: 'Next',
      pageOf: 'Page',
      totalItems: 'items',
    },
    genericError: 'Could not load business listings.',
    requestIdLabel: 'Request ID',
  },
  businessForm: {
    createTitle: 'Create new business listing',
    editTitle: 'Edit business listing',
    backCta: 'Back to businesses',
    viewPublicCta: 'View public page',
    loading: 'Loading business details…',
    saveCta: 'Save changes',
    savingCta: 'Saving…',
    createCta: 'Create draft',
    creatingCta: 'Creating…',
    savedNotice: 'Business listing saved.',
    createdNotice: 'Business listing created as draft.',
    statusUpdatedNotice: 'Business status updated.',
    moderationUpdatedNotice: 'Moderation flags updated.',
    basicSectionTitle: 'Identity & location',
    contactSectionTitle: 'Contact details & opening hours',
    translationsSectionTitle: 'Translations (RO required, EN / IT optional)',
    translationsHint: 'Romanian translation is required and acts as the fallback locale.',
    mediaSectionTitle: 'Cover photo',
    statusSectionTitle: 'Status transition',
    moderationSectionTitle: 'Moderation & ownership',
    dangerSectionTitle: 'Danger zone',
    slugLabel: 'URL Slug',
    slugPlaceholder: 'e.g. pensiunea-rodna-borsa',
    slugAutoHint: 'Lowercase letters, numbers, and hyphens (e.g. pensiunea-rodna-borsa).',
    businessTypeLabel: 'Business type',
    placeLabel: 'Linked Place / POI (optional)',
    placeNoneOption: 'No linked place',
    addressLabel: 'Address',
    addressPlaceholder: 'e.g. Str. Victoriei 42, Borșa, Maramureș',
    latitudeLabel: 'Latitude (optional)',
    latitudePlaceholder: 'e.g. 47.6542',
    longitudeLabel: 'Longitude (optional)',
    longitudePlaceholder: 'e.g. 24.6634',
    phoneLabel: 'Phone',
    phonePlaceholder: 'e.g. +40 740 123 456',
    emailLabel: 'Email',
    emailPlaceholder: 'e.g. contact@pensiunea-rodna.ro',
    websiteLabel: 'Website',
    websitePlaceholder: 'e.g. https://pensiunea-rodna.ro',
    priceTierLabel: 'Price tier',
    priceTierNone: 'Unspecified',
    localeTabs: LOCALE_TABS_EN,
    nameLabel: 'Name',
    namePlaceholder: 'e.g. Rodna Guesthouse',
    shortDescriptionLabel: 'Short description',
    shortDescriptionPlaceholder: 'e.g. Traditional guesthouse near the Olympic ski slope.',
    descriptionLabel: 'Full description',
    descriptionPlaceholder:
      'e.g. Family-run guesthouse overlooking the Rodna Mountains, breakfast included and private parking…',
    seoTitleLabel: 'SEO title',
    seoTitlePlaceholder: 'e.g. Rodna Guesthouse Borșa — Stay near the ski slope',
    seoDescriptionLabel: 'SEO description',
    seoDescriptionPlaceholder:
      'e.g. Book directly at Rodna Guesthouse in Borșa, Maramureș. Spacious rooms and quick slope access.',
    currentStatusLabel: 'Current status',
    transitionToLabel: 'Transition to:',
    noTransitionsAvailable: 'No status transitions available.',
    isFeaturedLabel: 'Featured (warm amber badge)',
    isVerifiedLabel: 'Verified by Borșa.ro',
    ownerIdLabel: 'Owner User ID (optional)',
    ownerIdPlaceholder: 'User ID (e.g. 12) or empty',
    ownerSearchPlaceholder: 'Search user by name or email…',
    ownerSearchClearCta: 'Clear owner',
    ownerSearchEmpty: 'No users found.',
    saveModerationCta: 'Save moderation',
    deleteCta: 'Delete business',
    statuses: BUSINESS_STATUSES_EN,
    types: BUSINESS_TYPES_EN,
    confirmDelete: {
      title: 'Delete this business listing?',
      description:
        'The listing will be removed from the public directory and soft-deleted. This action is recorded in the audit log.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    genericError: 'Could not save business listing.',
    requestIdLabel: 'Request ID',
  },
  placesList: {
    title: 'Map Places & POIs Management',
    subtitle: 'Manage attractions, trails, landmarks, and GPS coordinates around Borșa.',
    createCta: 'Add place / POI',
    searchPlaceholder: 'Search by name, slug, or address…',
    filterCategoryLabel: 'Category',
    filterPublishedLabel: 'Visibility',
    allFilter: 'All',
    publishedLabel: 'Published',
    unpublishedLabel: 'Unpublished',
    refreshCta: 'Refresh',
    loading: 'Loading places…',
    empty: 'No places match the selected filters.',
    colName: 'Place / POI',
    colCategory: 'Category',
    colCoordinates: 'Coordinates',
    colStatus: 'Visibility',
    colActions: 'Actions',
    editCta: 'Edit',
    deleteCta: 'Delete',
    deletedNotice: 'Place soft-deleted.',
    categories: PLACE_CATEGORIES_EN,
    confirmDelete: {
      title: 'Delete this place / POI?',
      description:
        'If active businesses or events reference this place, the server may reject the deletion.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    pagination: {
      previous: 'Previous',
      next: 'Next',
      pageOf: 'Page',
      totalItems: 'places',
    },
    genericError: 'Could not load places.',
    requestIdLabel: 'Request ID',
  },
  placeForm: {
    createTitle: 'Create new place / POI',
    editTitle: 'Edit place / POI',
    backCta: 'Back to places',
    loading: 'Loading place…',
    saveCta: 'Save changes',
    savingCta: 'Saving…',
    createCta: 'Create place',
    creatingCta: 'Creating…',
    savedNotice: 'Place changes saved.',
    createdNotice: 'Place created successfully.',
    detailsSectionTitle: 'Details & translations',
    coordinatesSectionTitle: 'GPS Coordinates & Interactive Map',
    coordinatesHint: 'Click on the map or drag the pin to position the coordinate accurately.',
    mapLoadingLabel: 'Loading interactive map…',
    mediaSectionTitle: 'Cover photo',
    dangerSectionTitle: 'Danger zone',
    slugLabel: 'URL Slug',
    categoryLabel: 'Category',
    isPublishedLabel: 'Published (visible on map)',
    nameRoLabel: 'Name (RO)*',
    nameEnLabel: 'Name (EN)',
    nameItLabel: 'Name (IT)',
    descriptionRoLabel: 'Description (RO)',
    descriptionEnLabel: 'Description (EN)',
    descriptionItLabel: 'Description (IT)',
    addressLabel: 'Address / Area',
    elevationLabel: 'Elevation (m)',
    latitudeLabel: 'Latitude',
    longitudeLabel: 'Longitude',
    resetBorsaCenterCta: 'Center on Borșa',
    deleteCta: 'Delete place',
    categories: PLACE_CATEGORIES_EN,
    confirmDelete: {
      title: 'Delete this place / POI?',
      description:
        'The place will be soft-deleted. Active business or event references may return a conflict.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    genericError: 'Could not save place.',
    requestIdLabel: 'Request ID',
  },
  articlesList: {
    title: 'Editorial Articles Management',
    subtitle: 'Draft, preview, and publish editorial guides for Borșa.',
    createCta: 'New article',
    taxonomiesCta: 'Categories & Tags',
    searchPlaceholder: 'Search by title or slug…',
    filterStatusLabel: 'Status',
    filterCategoryLabel: 'Category',
    filterTagLabel: 'Tag',
    allFilter: 'All',
    refreshCta: 'Refresh',
    loading: 'Loading articles…',
    empty: 'No articles match the selected filters.',
    colTitle: 'Title',
    colCategory: 'Category',
    colStatus: 'Status',
    colUpdated: 'Updated',
    colActions: 'Actions',
    noCategoryLabel: 'Uncategorized',
    editCta: 'Edit',
    viewPublicCta: 'Public article',
    deleteCta: 'Delete',
    deletedNotice: 'Article soft-deleted.',
    statuses: ARTICLE_STATUSES_EN,
    confirmDelete: {
      title: 'Delete this article?',
      description: 'The article will be soft-deleted and removed from public guides.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    pagination: {
      previous: 'Previous',
      next: 'Next',
      pageOf: 'Page',
      totalItems: 'articles',
    },
    genericError: 'Could not load articles.',
    requestIdLabel: 'Request ID',
  },
  articleForm: {
    createTitle: 'New article',
    editTitle: 'Edit article',
    backCta: 'Back to articles',
    viewPublicCta: 'Open public article',
    loading: 'Loading article…',
    saveCta: 'Save changes',
    savingCta: 'Saving…',
    createCta: 'Create draft',
    creatingCta: 'Creating…',
    savedNotice: 'Article saved.',
    createdNotice: 'Article created as draft.',
    statusUpdatedNotice: 'Article status updated.',
    metaSectionTitle: 'Metadata & taxonomy',
    translationsSectionTitle: 'Content & translations',
    mediaSectionTitle: 'Cover photo',
    statusSectionTitle: 'Publishing & archiving',
    dangerSectionTitle: 'Danger zone',
    slugLabel: 'URL Slug',
    slugRedirectNotice:
      'Changing the slug of a published article automatically creates a permanent 301 SlugRedirect from the old URL.',
    categoryLabel: 'Category',
    categoryNoneOption: 'No category',
    tagsLabel: 'Tags',
    noTagsAvailable: 'No tags defined yet.',
    localeTabs: LOCALE_TABS_EN,
    titleLabel: 'Title',
    excerptLabel: 'Excerpt (optional)',
    bodyLabel: 'Body (Markdown)',
    seoTitleLabel: 'SEO title',
    seoDescriptionLabel: 'SEO description',
    editModeTab: 'Edit',
    previewModeTab: 'Safe preview',
    previewEmptyHint: 'Write Markdown content to preview it here.',
    currentStatusLabel: 'Current status',
    transitionToLabel: 'Transition to:',
    noTransitionsAvailable: 'Archived articles cannot transition further.',
    deleteCta: 'Delete article',
    statuses: ARTICLE_STATUSES_EN,
    confirmDelete: {
      title: 'Delete this article?',
      description: 'The article will be soft-deleted and removed from public guides.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    genericError: 'Could not save article.',
    requestIdLabel: 'Request ID',
  },
  taxonomies: {
    title: 'Categories & Tags',
    subtitle: 'Organize editorial guides with localized categories and topic tags.',
    backToArticlesCta: 'Back to articles',
    categoriesTab: 'Categories',
    tagsTab: 'Tags',
    loading: 'Loading taxonomies…',
    emptyCategories: 'No categories defined yet.',
    emptyTags: 'No tags defined yet.',
    createCategoryTitle: 'Add new category',
    editCategoryTitle: 'Edit category',
    createTagTitle: 'Add new tag',
    editTagTitle: 'Edit tag',
    slugLabel: 'URL Slug',
    nameRoLabel: 'Name (RO)*',
    nameEnLabel: 'Name (EN)',
    nameItLabel: 'Name (IT)',
    descriptionRoLabel: 'Description (RO)',
    sortOrderLabel: 'Sort order',
    tagNameLabel: 'Tag name*',
    saveCta: 'Save',
    createCta: 'Create',
    cancelEditCta: 'Cancel',
    editCta: 'Edit',
    deleteCta: 'Delete',
    savedNotice: 'Changes saved.',
    deletedNotice: 'Item deleted.',
    confirmDeleteCategory: {
      title: 'Delete this category?',
      description: 'The category will be soft-deleted. Existing articles remain intact.',
      confirmCta: 'Delete category',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    confirmDeleteTag: {
      title: 'Delete this tag?',
      description: 'The tag will be soft-deleted and removed from public filters.',
      confirmCta: 'Delete tag',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    genericError: 'Operation failed.',
    requestIdLabel: 'Request ID',
  },
  eventsList: {
    title: 'Events Management',
    subtitle: 'Schedule, publish, and manage local events in the Europe/Bucharest timezone.',
    createCta: 'New event',
    searchPlaceholder: 'Search by title, slug, or venue…',
    filterStatusLabel: 'Status',
    filterCategoryLabel: 'Category',
    filterTimeframeLabel: 'Timeframe',
    timeframeAll: 'All',
    timeframeUpcoming: 'Upcoming',
    timeframePast: 'Past',
    allFilter: 'All',
    refreshCta: 'Refresh',
    loading: 'Loading events…',
    empty: 'No events match the selected filters.',
    colTitle: 'Event',
    colSchedule: 'Schedule (Europe/Bucharest)',
    colCategory: 'Category',
    colStatus: 'Status',
    colActions: 'Actions',
    featuredBadge: 'Featured',
    allDayBadge: 'All day',
    editCta: 'Edit',
    viewPublicCta: 'Public page',
    deleteCta: 'Delete',
    deletedNotice: 'Event soft-deleted.',
    statuses: EVENT_STATUSES_EN,
    categories: EVENT_CATEGORIES_EN,
    confirmDelete: {
      title: 'Delete this event?',
      description: 'The event will be removed from the public calendar and soft-deleted.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    pagination: {
      previous: 'Previous',
      next: 'Next',
      pageOf: 'Page',
      totalItems: 'events',
    },
    genericError: 'Could not load events.',
    requestIdLabel: 'Request ID',
  },
  eventForm: {
    createTitle: 'New event',
    editTitle: 'Edit event',
    backCta: 'Back to events',
    viewPublicCta: 'View public page',
    loading: 'Loading event…',
    saveCta: 'Save changes',
    savingCta: 'Saving…',
    createCta: 'Create draft',
    creatingCta: 'Creating…',
    savedNotice: 'Event saved.',
    createdNotice: 'Event created as draft.',
    statusUpdatedNotice: 'Event status updated.',
    scheduleSectionTitle: 'Schedule & category',
    scheduleTimezoneHint: 'Dates and times are interpreted in Romania time (Europe/Bucharest).',
    locationSectionTitle: 'Location & tickets',
    translationsSectionTitle: 'Translations (RO required, EN / IT optional)',
    mediaSectionTitle: 'Cover photo',
    statusSectionTitle: 'Event status',
    dangerSectionTitle: 'Danger zone',
    slugLabel: 'URL Slug',
    categoryLabel: 'Category',
    startsAtLabel: 'Starts at (Europe/Bucharest)',
    endsAtLabel: 'Ends at (Europe/Bucharest)',
    isAllDayLabel: 'All-day event',
    isFeaturedLabel: 'Featured (warm amber badge)',
    placeLabel: 'Linked Place / POI (optional)',
    placeNoneOption: 'No linked place',
    venueNameLabel: 'Venue name',
    venueAddressLabel: 'Venue address',
    latitudeLabel: 'Latitude (optional)',
    longitudeLabel: 'Longitude (optional)',
    ticketUrlLabel: 'Ticket / registration URL',
    localeTabs: LOCALE_TABS_EN,
    titleLabel: 'Title',
    summaryLabel: 'Summary',
    descriptionLabel: 'Full description',
    venueNoteLabel: 'Venue / access note',
    currentStatusLabel: 'Current status',
    transitionToLabel: 'Transition to:',
    noTransitionsAvailable: 'Archived events cannot transition further.',
    deleteCta: 'Delete event',
    statuses: EVENT_STATUSES_EN,
    categories: EVENT_CATEGORIES_EN,
    confirmDelete: {
      title: 'Delete this event?',
      description: 'The event will be removed from the public calendar and soft-deleted.',
      confirmCta: 'Confirm delete',
      deletingCta: 'Deleting…',
      cancelCta: 'Cancel',
    },
    genericError: 'Could not save event.',
    requestIdLabel: 'Request ID',
  },
};

const IT_MANAGE_DICTIONARY: ManageDictionary = {
  subnav: {
    ariaLabel: 'Navigazione gestione editoriale e directory',
    businessesTab: 'Attività',
    placesTab: 'Luoghi & POI',
    articlesTab: 'Articoli',
    taxonomiesTab: 'Categorie & Tag',
    eventsTab: 'Eventi',
  },
  businessesList: {
    title: 'Gestione Attività & Servizi',
    subtitle: 'Crea, modera, metti in evidenza e pubblica le schede della directory di Borșa.',
    createCta: 'Nuova attività',
    searchPlaceholder: 'Cerca per nome, slug o indirizzo…',
    filterStatusLabel: 'Stato',
    filterTypeLabel: 'Tipo attività',
    filterFeaturedLabel: 'In evidenza',
    filterVerifiedLabel: 'Verificata',
    allFilter: 'Tutte',
    yesLabel: 'Sì',
    noLabel: 'No',
    refreshCta: 'Aggiorna',
    loading: 'Caricamento attività…',
    empty: 'Nessuna attività corrisponde ai filtri selezionati.',
    colName: 'Attività',
    colType: 'Tipo',
    colStatus: 'Stato',
    colFlags: 'Badge',
    colActions: 'Azioni',
    featuredBadge: 'In evidenza',
    verifiedBadge: 'Verificata',
    editCta: 'Modifica',
    viewPublicCta: 'Pagina pubblica',
    deleteCta: 'Elimina',
    deletedNotice: 'Attività eliminata (soft-delete).',
    statuses: BUSINESS_STATUSES_IT,
    types: BUSINESS_TYPES_IT,
    confirmDelete: {
      title: 'Eliminare questa attività?',
      description:
        'La scheda verrà rimossa dalla directory pubblica ed eliminata logicamente. Azione registrata nel registro di audit.',
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    pagination: {
      previous: 'Precedente',
      next: 'Successiva',
      pageOf: 'Pagina',
      totalItems: 'elementi',
    },
    genericError: 'Impossibile caricare le attività.',
    requestIdLabel: 'ID richiesta',
  },
  businessForm: {
    createTitle: 'Crea nuova attività',
    editTitle: 'Modifica attività',
    backCta: 'Torna alle attività',
    viewPublicCta: 'Vedi pagina pubblica',
    loading: 'Caricamento dati attività…',
    saveCta: 'Salva modifiche',
    savingCta: 'Salvataggio…',
    createCta: 'Crea bozza',
    creatingCta: 'Creazione…',
    savedNotice: 'Modifiche salvate.',
    createdNotice: 'Attività creata come bozza.',
    statusUpdatedNotice: 'Stato aggiornato.',
    moderationUpdatedNotice: 'Impostazioni di moderazione aggiornate.',
    basicSectionTitle: 'Identità e posizione',
    contactSectionTitle: 'Contatti e orari',
    translationsSectionTitle: 'Traduzioni (RO obbligatorio, EN / IT opzionale)',
    translationsHint: 'La traduzione in rumeno è obbligatoria e funge da fallback.',
    mediaSectionTitle: 'Foto di copertina',
    statusSectionTitle: 'Transizione di stato',
    moderationSectionTitle: 'Moderazione e proprietà',
    dangerSectionTitle: 'Zona pericolosa',
    slugLabel: 'Slug URL',
    slugPlaceholder: 'es. pensiunea-rodna-borsa',
    slugAutoHint: 'Lettere minuscole, cifre e trattini (es. pensiunea-rodna-borsa).',
    businessTypeLabel: 'Tipo attività',
    placeLabel: 'Luogo / POI collegato (opzionale)',
    placeNoneOption: 'Nessun luogo collegato',
    addressLabel: 'Indirizzo',
    addressPlaceholder: 'es. Str. Victoriei 42, Borșa, Maramureș',
    latitudeLabel: 'Latitudine (opzionale)',
    latitudePlaceholder: 'es. 47.6542',
    longitudeLabel: 'Longitudine (opzionale)',
    longitudePlaceholder: 'es. 24.6634',
    phoneLabel: 'Telefono',
    phonePlaceholder: 'es. +40 740 123 456',
    emailLabel: 'Email',
    emailPlaceholder: 'es. contact@pensiunea-rodna.ro',
    websiteLabel: 'Sito web',
    websitePlaceholder: 'es. https://pensiunea-rodna.ro',
    priceTierLabel: 'Fascia di prezzo',
    priceTierNone: 'Non specificata',
    localeTabs: LOCALE_TABS_IT,
    nameLabel: 'Nome',
    namePlaceholder: 'es. Pensione Rodna',
    shortDescriptionLabel: 'Descrizione breve',
    shortDescriptionPlaceholder: 'es. Struttura tradizionale vicino alla pista olimpica.',
    descriptionLabel: 'Descrizione completa',
    descriptionPlaceholder:
      'es. Pensione a conduzione familiare con vista sui Monti Rodna, colazione inclusa e parcheggio privato…',
    seoTitleLabel: 'Titolo SEO',
    seoTitlePlaceholder: 'es. Pensione Rodna Borșa — Soggiorno vicino alle piste',
    seoDescriptionLabel: 'Descrizione SEO',
    seoDescriptionPlaceholder:
      'es. Prenota direttamente alla Pensione Rodna a Borșa, Maramureș. Camere spaziose e accesso rapido alle piste.',
    currentStatusLabel: 'Stato attuale',
    transitionToLabel: 'Passa allo stato:',
    noTransitionsAvailable: 'Nessuna transizione disponibile.',
    isFeaturedLabel: 'In evidenza (badge ambra)',
    isVerifiedLabel: 'Verificata da Borșa.ro',
    ownerIdLabel: 'ID proprietario (opzionale)',
    ownerIdPlaceholder: 'ID utente (es. 12) o vuoto',
    ownerSearchPlaceholder: 'Cerca utente per nome o email…',
    ownerSearchClearCta: 'Rimuovi proprietario',
    ownerSearchEmpty: 'Nessun utente trovato.',
    saveModerationCta: 'Salva moderazione',
    deleteCta: 'Elimina attività',
    statuses: BUSINESS_STATUSES_IT,
    types: BUSINESS_TYPES_IT,
    confirmDelete: {
      title: 'Eliminare questa attività?',
      description:
        'La scheda verrà rimossa dalla directory pubblica ed eliminata logicamente. Azione registrata nel registro di audit.',
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    genericError: 'Errore durante il salvataggio.',
    requestIdLabel: 'ID richiesta',
  },
  placesList: {
    title: 'Gestione Luoghi & POI',
    subtitle: 'Gestisci attrazioni, sentieri e coordinate GPS nel territorio di Borșa.',
    createCta: 'Nuovo luogo / POI',
    searchPlaceholder: 'Cerca per nome, slug o indirizzo…',
    filterCategoryLabel: 'Categoria',
    filterPublishedLabel: 'Visibilità',
    allFilter: 'Tutti',
    publishedLabel: 'Pubblicato',
    unpublishedLabel: 'Non pubblicato',
    refreshCta: 'Aggiorna',
    loading: 'Caricamento luoghi…',
    empty: 'Nessun luogo corrisponde ai filtri.',
    colName: 'Luogo / POI',
    colCategory: 'Categoria',
    colCoordinates: 'Coordinate',
    colStatus: 'Visibilità',
    colActions: 'Azioni',
    editCta: 'Modifica',
    deleteCta: 'Elimina',
    deletedNotice: 'Luogo eliminato.',
    categories: PLACE_CATEGORIES_IT,
    confirmDelete: {
      title: 'Eliminare questo luogo / POI?',
      description:
        'Se il luogo è collegato ad attività o eventi attivi, il server può rifiutare la rimozione.',
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    pagination: {
      previous: 'Precedente',
      next: 'Successiva',
      pageOf: 'Pagina',
      totalItems: 'luoghi',
    },
    genericError: 'Impossibile caricare i luoghi.',
    requestIdLabel: 'ID richiesta',
  },
  placeForm: {
    createTitle: 'Crea nuovo luogo / POI',
    editTitle: 'Modifica luogo / POI',
    backCta: 'Torna ai luoghi',
    loading: 'Caricamento luogo…',
    saveCta: 'Salva modifiche',
    savingCta: 'Salvataggio…',
    createCta: 'Crea luogo',
    creatingCta: 'Creazione…',
    savedNotice: 'Luogo salvato.',
    createdNotice: 'Luogo creato con successo.',
    detailsSectionTitle: 'Dettagli e traduzioni',
    coordinatesSectionTitle: 'Coordinate GPS & Mappa interattiva',
    coordinatesHint: 'Clicca sulla mappa o trascina il segnaposto per impostare le coordinate.',
    mapLoadingLabel: 'Caricamento mappa interattiva…',
    mediaSectionTitle: 'Foto di copertina',
    dangerSectionTitle: 'Zona pericolosa',
    slugLabel: 'Slug URL',
    categoryLabel: 'Categoria',
    isPublishedLabel: 'Pubblicato (visibile sulla mappa)',
    nameRoLabel: 'Nome (RO)*',
    nameEnLabel: 'Nome (EN)',
    nameItLabel: 'Nome (IT)',
    descriptionRoLabel: 'Descrizione (RO)',
    descriptionEnLabel: 'Descrizione (EN)',
    descriptionItLabel: 'Descrizione (IT)',
    addressLabel: 'Indirizzo / Zona',
    elevationLabel: 'Altitudine (m)',
    latitudeLabel: 'Latitudine',
    longitudeLabel: 'Longitudine',
    resetBorsaCenterCta: 'Centra su Borșa',
    deleteCta: 'Elimina luogo',
    categories: PLACE_CATEGORIES_IT,
    confirmDelete: {
      title: 'Eliminare questo luogo / POI?',
      description:
        'Il luogo verrà eliminato logicamente. Riferimenti attivi possono generare un conflitto.',
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    genericError: 'Errore durante il salvataggio del luogo.',
    requestIdLabel: 'ID richiesta',
  },
  articlesList: {
    title: 'Gestione Articoli & Guide',
    subtitle: 'Scrivi, visualizza in anteprima e pubblica le guide editoriali di Borșa.',
    createCta: 'Nuovo articolo',
    taxonomiesCta: 'Categorie & Tag',
    searchPlaceholder: 'Cerca per titolo o slug…',
    filterStatusLabel: 'Stato',
    filterCategoryLabel: 'Categoria',
    filterTagLabel: 'Tag',
    allFilter: 'Tutti',
    refreshCta: 'Aggiorna',
    loading: 'Caricamento articoli…',
    empty: 'Nessun articolo corrisponde ai filtri.',
    colTitle: 'Titolo',
    colCategory: 'Categoria',
    colStatus: 'Stato',
    colUpdated: 'Aggiornato',
    colActions: 'Azioni',
    noCategoryLabel: 'Senza categoria',
    editCta: 'Modifica',
    viewPublicCta: 'Articolo pubblico',
    deleteCta: 'Elimina',
    deletedNotice: 'Articolo eliminato.',
    statuses: ARTICLE_STATUSES_IT,
    confirmDelete: {
      title: 'Eliminare questo articolo?',
      description: "L'articolo verrà rimosso dalle guide pubbliche ed eliminato logicamente.",
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    pagination: {
      previous: 'Precedente',
      next: 'Successiva',
      pageOf: 'Pagina',
      totalItems: 'articoli',
    },
    genericError: 'Impossibile caricare gli articoli.',
    requestIdLabel: 'ID richiesta',
  },
  articleForm: {
    createTitle: 'Nuovo articolo',
    editTitle: 'Modifica articolo',
    backCta: 'Torna agli articoli',
    viewPublicCta: 'Apri articolo pubblico',
    loading: 'Caricamento articolo…',
    saveCta: 'Salva modifiche',
    savingCta: 'Salvataggio…',
    createCta: 'Crea bozza',
    creatingCta: 'Creazione…',
    savedNotice: 'Articolo salvato.',
    createdNotice: 'Articolo creato come bozza.',
    statusUpdatedNotice: "Stato dell'articolo aggiornato.",
    metaSectionTitle: 'Metadati e tassonomia',
    translationsSectionTitle: 'Contenuto e traduzioni',
    mediaSectionTitle: 'Foto di copertina',
    statusSectionTitle: 'Pubblicazione e archiviazione',
    dangerSectionTitle: 'Zona pericolosa',
    slugLabel: 'Slug URL',
    slugRedirectNotice:
      'La modifica dello slug di un articolo pubblicato crea automaticamente un reindirizzamento permanente 301.',
    categoryLabel: 'Categoria',
    categoryNoneOption: 'Nessuna categoria',
    tagsLabel: 'Tag',
    noTagsAvailable: 'Nessun tag definito.',
    localeTabs: LOCALE_TABS_IT,
    titleLabel: 'Titolo',
    excerptLabel: 'Estratto (opzionale)',
    bodyLabel: 'Contenuto (Markdown)',
    seoTitleLabel: 'Titolo SEO',
    seoDescriptionLabel: 'Descrizione SEO',
    editModeTab: 'Modifica',
    previewModeTab: 'Anteprima sicura',
    previewEmptyHint: 'Inserisci contenuto Markdown per vedere l’anteprima.',
    currentStatusLabel: 'Stato attuale',
    transitionToLabel: 'Passa allo stato:',
    noTransitionsAvailable: 'Gli articoli archiviati non possono cambiare stato.',
    deleteCta: 'Elimina articolo',
    statuses: ARTICLE_STATUSES_IT,
    confirmDelete: {
      title: 'Eliminare questo articolo?',
      description: "L'articolo verrà rimosso dalle guide pubbliche ed eliminato logicamente.",
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    genericError: "Errore durante il salvataggio dell'articolo.",
    requestIdLabel: 'ID richiesta',
  },
  taxonomies: {
    title: 'Categorie & Tag',
    subtitle: 'Organizza le guide editoriali con categorie localizzate e tag tematici.',
    backToArticlesCta: 'Torna agli articoli',
    categoriesTab: 'Categorie',
    tagsTab: 'Tag',
    loading: 'Caricamento tassonomie…',
    emptyCategories: 'Nessuna categoria definita.',
    emptyTags: 'Nessun tag definito.',
    createCategoryTitle: 'Nuova categoria',
    editCategoryTitle: 'Modifica categoria',
    createTagTitle: 'Nuovo tag',
    editTagTitle: 'Modifica tag',
    slugLabel: 'Slug URL',
    nameRoLabel: 'Nome (RO)*',
    nameEnLabel: 'Nome (EN)',
    nameItLabel: 'Nome (IT)',
    descriptionRoLabel: 'Descrizione (RO)',
    sortOrderLabel: 'Ordine',
    tagNameLabel: 'Nome tag*',
    saveCta: 'Salva',
    createCta: 'Crea',
    cancelEditCta: 'Annulla',
    editCta: 'Modifica',
    deleteCta: 'Elimina',
    savedNotice: 'Modifiche salvate.',
    deletedNotice: 'Elemento eliminato.',
    confirmDeleteCategory: {
      title: 'Eliminare questa categoria?',
      description: 'La categoria verrà eliminata logicamente.',
      confirmCta: 'Elimina categoria',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    confirmDeleteTag: {
      title: 'Eliminare questo tag?',
      description: 'Il tag verrà eliminato logicamente.',
      confirmCta: 'Elimina tag',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    genericError: 'Operazione non riuscita.',
    requestIdLabel: 'ID richiesta',
  },
  eventsList: {
    title: 'Gestione Eventi',
    subtitle: 'Programma, pubblica e gestisci gli eventi locali nel fuso Europe/Bucharest.',
    createCta: 'Nuovo evento',
    searchPlaceholder: 'Cerca per titolo, slug o luogo…',
    filterStatusLabel: 'Stato',
    filterCategoryLabel: 'Categoria',
    filterTimeframeLabel: 'Periodo',
    timeframeAll: 'Tutti',
    timeframeUpcoming: 'Prossimi',
    timeframePast: 'Passati',
    allFilter: 'Tutti',
    refreshCta: 'Aggiorna',
    loading: 'Caricamento eventi…',
    empty: 'Nessun evento corrisponde ai filtri.',
    colTitle: 'Evento',
    colSchedule: 'Programma (Europe/Bucharest)',
    colCategory: 'Categoria',
    colStatus: 'Stato',
    colActions: 'Azioni',
    featuredBadge: 'In evidenza',
    allDayBadge: 'Tutto il giorno',
    editCta: 'Modifica',
    viewPublicCta: 'Pagina pubblica',
    deleteCta: 'Elimina',
    deletedNotice: 'Evento eliminato.',
    statuses: EVENT_STATUSES_IT,
    categories: EVENT_CATEGORIES_IT,
    confirmDelete: {
      title: 'Eliminare questo evento?',
      description: "L'evento verrà rimosso dal calendario pubblico ed eliminato logicamente.",
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    pagination: {
      previous: 'Precedente',
      next: 'Successiva',
      pageOf: 'Pagina',
      totalItems: 'eventi',
    },
    genericError: 'Impossibile caricare gli eventi.',
    requestIdLabel: 'ID richiesta',
  },
  eventForm: {
    createTitle: 'Nuovo evento',
    editTitle: 'Modifica evento',
    backCta: 'Torna agli eventi',
    viewPublicCta: 'Vedi pagina pubblica',
    loading: 'Caricamento evento…',
    saveCta: 'Salva modifiche',
    savingCta: 'Salvataggio…',
    createCta: 'Crea bozza',
    creatingCta: 'Creazione…',
    savedNotice: 'Evento salvato.',
    createdNotice: 'Evento creato come bozza.',
    statusUpdatedNotice: "Stato dell'evento aggiornato.",
    scheduleSectionTitle: 'Programma e categoria',
    scheduleTimezoneHint:
      'Date e orari sono interpretati nel fuso della Romania (Europe/Bucharest).',
    locationSectionTitle: 'Luogo e biglietti',
    translationsSectionTitle: 'Traduzioni (RO obbligatorio, EN / IT opzionale)',
    mediaSectionTitle: 'Foto di copertina',
    statusSectionTitle: 'Stato evento',
    dangerSectionTitle: 'Zona pericolosa',
    slugLabel: 'Slug URL',
    categoryLabel: 'Categoria',
    startsAtLabel: 'Inizio (Europe/Bucharest)',
    endsAtLabel: 'Fine (Europe/Bucharest)',
    isAllDayLabel: 'Evento per tutta la giornata',
    isFeaturedLabel: 'In evidenza (badge ambra)',
    placeLabel: 'Luogo / POI collegato (opzionale)',
    placeNoneOption: 'Nessun luogo collegato',
    venueNameLabel: 'Nome luogo',
    venueAddressLabel: 'Indirizzo luogo',
    latitudeLabel: 'Latitudine (opzionale)',
    longitudeLabel: 'Longitudine (opzionale)',
    ticketUrlLabel: 'URL biglietti / iscrizione',
    localeTabs: LOCALE_TABS_IT,
    titleLabel: 'Titolo',
    summaryLabel: 'Riepilogo',
    descriptionLabel: 'Descrizione completa',
    venueNoteLabel: 'Note accesso / luogo',
    currentStatusLabel: 'Stato attuale',
    transitionToLabel: 'Passa allo stato:',
    noTransitionsAvailable: 'Gli eventi archiviati non possono cambiare stato.',
    deleteCta: 'Elimina evento',
    statuses: EVENT_STATUSES_IT,
    categories: EVENT_CATEGORIES_IT,
    confirmDelete: {
      title: 'Eliminare questo evento?',
      description: "L'evento verrà rimosso dal calendario pubblico ed eliminato logicamente.",
      confirmCta: 'Conferma eliminazione',
      deletingCta: 'Eliminazione…',
      cancelCta: 'Annulla',
    },
    genericError: "Errore durante il salvataggio dell'evento.",
    requestIdLabel: 'ID richiesta',
  },
};

const MANAGE_DICTIONARIES: Record<ContentLocale, ManageDictionary> = {
  ro: RO_MANAGE_DICTIONARY,
  en: EN_MANAGE_DICTIONARY,
  it: IT_MANAGE_DICTIONARY,
};

export function getManageDictionary(locale: ContentLocale): ManageDictionary {
  return MANAGE_DICTIONARIES[locale];
}
