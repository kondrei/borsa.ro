import type { SearchEntityType } from '@borsa/shared';
import type { ContentLocale } from './config';
import { resolveLocale } from './config';

export interface SearchDictionary {
  readonly seo: {
    readonly title: string;
    readonly titleWithQuery: string;
    readonly description: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
  };
  readonly form: {
    readonly inputPlaceholder: string;
    readonly inputAriaLabel: string;
    readonly submitLabel: string;
    readonly clearLabel: string;
    readonly facetAriaLabel: string;
    readonly allFacet: string;
  };
  readonly entityTypes: Readonly<Record<SearchEntityType, string>>;
  readonly results: {
    readonly summaryCount: string;
    readonly minLengthTitle: string;
    readonly minLengthDescription: string;
    readonly suggestionsLabel: string;
    readonly suggestions: readonly string[];
    readonly emptyTitle: string;
    readonly emptyDescription: string;
    readonly openResult: string;
    readonly previousPage: string;
    readonly nextPage: string;
    readonly pageOf: string;
    readonly throttledTitle: string;
  };
}

const roSearch: SearchDictionary = {
  seo: {
    title: 'Căutare — Borșa.ro',
    titleWithQuery: 'Rezultate pentru „{query}” — Borșa.ro',
    description: 'Caută ghiduri turistice, firme locale și evenimente din Borșa, Maramureș.',
  },
  hero: {
    eyebrow: 'Căutare unificată · Borșa',
    title: 'Caută pe Borșa.ro',
    subtitle:
      'Găsește rapid ghiduri montane, pensiuni, restaurante și evenimente — cu sau fără diacritice.',
  },
  form: {
    inputPlaceholder: 'Caută pârtie, Cascada Cailor, pensiune, festival...',
    inputAriaLabel: 'Caută în Borșa.ro',
    submitLabel: 'Caută',
    clearLabel: 'Șterge căutarea',
    facetAriaLabel: 'Filtrează rezultatele după tip',
    allFacet: 'Toate',
  },
  entityTypes: {
    article: 'Ghiduri & Articole',
    business: 'Firme & Servicii',
    event: 'Evenimente',
  },
  results: {
    summaryCount: '{total} rezultate pentru „{query}”',
    minLengthTitle: 'Introdu cel puțin 2 caractere pentru a căuta',
    minLengthDescription: 'Poți căuta cu diacritice românești (ă, â, î, ș, ț) sau fără diacritice.',
    suggestionsLabel: 'Căutări populare:',
    suggestions: ['Pârtia Olimpică', 'Cascada Cailor', 'Pasul Prislop', 'pensiune'],
    emptyTitle: 'Nu am găsit rezultate pentru „{query}”',
    emptyDescription:
      'Încearcă un termen mai scurt, verifică ortografia sau elimină filtrele de tip.',
    openResult: 'Deschide',
    previousPage: 'Pagina anterioară',
    nextPage: 'Pagina următoare',
    pageOf: 'Pagina {page} din {total}',
    throttledTitle: 'Prea multe căutări într-un interval scurt',
  },
};

const enSearch: SearchDictionary = {
  seo: {
    title: 'Search — Borșa.ro',
    titleWithQuery: 'Results for “{query}” — Borșa.ro',
    description: 'Search travel guides, local businesses, and events in Borșa, Maramureș.',
  },
  hero: {
    eyebrow: 'Unified Search · Borșa',
    title: 'Search Borșa.ro',
    subtitle:
      'Find mountain guides, guesthouses, restaurants, and events — with full Romanian diacritic support.',
  },
  form: {
    inputPlaceholder: 'Search slopes, Cascada Cailor, guesthouse, festival...',
    inputAriaLabel: 'Search Borșa.ro',
    submitLabel: 'Search',
    clearLabel: 'Clear search',
    facetAriaLabel: 'Filter results by type',
    allFacet: 'All',
  },
  entityTypes: {
    article: 'Guides & Articles',
    business: 'Directory & Businesses',
    event: 'Events',
  },
  results: {
    summaryCount: '{total} results for “{query}”',
    minLengthTitle: 'Enter at least 2 characters to search',
    minLengthDescription: 'Supports Romanian diacritics (ă, â, î, ș, ț) as well as plain ASCII.',
    suggestionsLabel: 'Popular searches:',
    suggestions: ['Pârtia Olimpică', 'Cascada Cailor', 'Pasul Prislop', 'pensiune'],
    emptyTitle: 'No results found for “{query}”',
    emptyDescription: 'Try a shorter keyword, check spelling, or clear the type filters.',
    openResult: 'Open',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    pageOf: 'Page {page} of {total}',
    throttledTitle: 'Too many search requests',
  },
};

const itSearch: SearchDictionary = {
  seo: {
    title: 'Ricerca — Borșa.ro',
    titleWithQuery: 'Risultati per “{query}” — Borșa.ro',
    description: 'Cerca guide turistiche, attività locali ed eventi a Borșa, Maramureș.',
  },
  hero: {
    eyebrow: 'Ricerca unificata · Borșa',
    title: 'Cerca su Borșa.ro',
    subtitle:
      'Trova guide di montagna, pensioni, ristoranti ed eventi — con supporto per i segni diacritici romeni.',
  },
  form: {
    inputPlaceholder: 'Cerca piste, Cascada Cailor, pensione, festival...',
    inputAriaLabel: 'Cerca su Borșa.ro',
    submitLabel: 'Cerca',
    clearLabel: 'Cancella ricerca',
    facetAriaLabel: 'Filtra i risultati per tipo',
    allFacet: 'Tutti',
  },
  entityTypes: {
    article: 'Guide & Articoli',
    business: 'Attività & Servizi',
    event: 'Eventi',
  },
  results: {
    summaryCount: '{total} risultati per “{query}”',
    minLengthTitle: 'Inserisci almeno 2 caratteri per cercare',
    minLengthDescription: 'Supporta sia i diacritici romeni (ă, â, î, ș, ț) sia il testo semplice.',
    suggestionsLabel: 'Ricerche popolari:',
    suggestions: ['Pârtia Olimpică', 'Cascada Cailor', 'Pasul Prislop', 'pensiune'],
    emptyTitle: 'Nessun risultato trovato per “{query}”',
    emptyDescription: 'Prova un termine più breve o rimuovi i filtri di categoria.',
    openResult: 'Apri',
    previousPage: 'Pagina precedente',
    nextPage: 'Pagina successiva',
    pageOf: 'Pagina {page} di {total}',
    throttledTitle: 'Troppe ricerche in poco tempo',
  },
};

const SEARCH_DICTIONARIES: Record<ContentLocale, SearchDictionary> = {
  ro: roSearch,
  en: enSearch,
  it: itSearch,
};

export function getSearchDictionary(locale: string | null | undefined): SearchDictionary {
  return SEARCH_DICTIONARIES[resolveLocale(locale)];
}
