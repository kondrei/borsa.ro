import type {
  AbuseReportReason,
  AbuseReportStatus,
  AssignableUserRole,
  BillingInterval,
  BusinessClaimStatus,
  BusinessStatus,
  BusinessType,
  CommunityPostKind,
  CommunityPostStatus,
  ConditionKind,
  ConditionSeverity,
  PlanTarget,
  SubscriptionStatus,
  UserStatus,
} from '@borsa/shared';
import type { OpeningHoursDayKey } from '@/lib/directory/opening-hours';
import type { ContentLocale } from './config';

export interface MediaUploaderLabels {
  readonly dropzoneTitle: string;
  readonly dropzoneHint: string;
  readonly chooseFileCta: string;
  readonly uploadingLabel: string;
  readonly confirmingLabel: string;
  readonly cancelUploadCta: string;
  readonly retryUploadCta: string;
  readonly removeAssetCta: string;
  readonly removingLabel: string;
  readonly attachedBadge: string;
  readonly altTextLabel: string;
  readonly altTextPlaceholder: string;
  readonly invalidTypeError: string;
  readonly fileTooLargeError: string;
  readonly networkError: string;
  readonly abortedError: string;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface OpeningHoursEditorLabels {
  readonly sectionTitle: string;
  readonly sectionSubtitle: string;
  readonly days: Record<OpeningHoursDayKey, string>;
  readonly statusClosed: string;
  readonly status24h: string;
  readonly statusCustom: string;
  readonly addRangeCta: string;
  readonly removeRangeCta: string;
  readonly openLabel: string;
  readonly closeLabel: string;
  readonly noteLabel: string;
  readonly notePlaceholder: string;
  readonly previewLabel: string;
  readonly previewOpenNow: string;
  readonly previewClosedNow: string;
  readonly previewUnspecified: string;
  readonly invalidRangeError: string;
}

export interface DashboardShellLabels {
  readonly portalEyebrow: string;
  readonly navAriaLabel: string;
  readonly ownerNav: string;
  readonly moderationNav: string;
  readonly manageSectionHeading: string;
  readonly manageBusinessesNav: string;
  readonly managePlacesNav: string;
  readonly manageArticlesNav: string;
  readonly manageEventsNav: string;
  readonly adminNav: string;
  readonly billingNav: string;
  readonly accountLink: string;
  readonly noAccessTitle: string;
  readonly noAccessBody: string;
  readonly backToAccountCta: string;
}

export interface OwnerDashboardLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly loading: string;
  readonly refreshCta: string;
  readonly listingsSectionTitle: string;
  readonly emptyListings: string;
  readonly browseDirectoryCta: string;
  readonly editCta: string;
  readonly viewPublicCta: string;
  readonly featuredBadge: string;
  readonly verifiedBadge: string;
  readonly claimsSectionTitle: string;
  readonly emptyClaims: string;
  readonly listingIdPrefix: string;
  readonly submittedAtLabel: string;
  readonly reviewedAtLabel: string;
  readonly reviewNoteLabel: string;
  readonly businessStatuses: Record<BusinessStatus, string>;
  readonly businessTypes: Record<BusinessType, string>;
  readonly claimStatuses: Record<BusinessClaimStatus, string>;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface OwnerEditorLabels {
  readonly title: string;
  readonly backToListingsCta: string;
  readonly viewPublicCta: string;
  readonly loading: string;
  readonly saveCta: string;
  readonly savingCta: string;
  readonly savedNotice: string;
  readonly metadataSectionTitle: string;
  readonly translationsSectionTitle: string;
  readonly translationsHint: string;
  readonly mediaSectionTitle: string;
  readonly mediaSectionHint: string;
  readonly businessTypeLabel: string;
  readonly addressLabel: string;
  readonly phoneLabel: string;
  readonly emailLabel: string;
  readonly websiteLabel: string;
  readonly priceTierLabel: string;
  readonly priceTierNone: string;
  readonly localeTabs: Record<ContentLocale, string>;
  readonly nameLabel: string;
  readonly shortDescriptionLabel: string;
  readonly descriptionLabel: string;
  readonly seoTitleLabel: string;
  readonly seoDescriptionLabel: string;
  readonly businessTypes: Record<BusinessType, string>;
  readonly businessStatuses: Record<BusinessStatus, string>;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface ModerationDashboardLabels {
  readonly subNavAriaLabel: string;
  readonly postsTab: string;
  readonly reportsTab: string;
  readonly claimsTab: string;
  readonly genericError: string;
  readonly requestIdLabel: string;
  readonly posts: {
    readonly title: string;
    readonly subtitle: string;
    readonly filterStatusLabel: string;
    readonly filterKindLabel: string;
    readonly allFilter: string;
    readonly refreshCta: string;
    readonly loading: string;
    readonly empty: string;
    readonly inspectCta: string;
    readonly closeDrawerCta: string;
    readonly authorLabel: string;
    readonly contactSectionTitle: string;
    readonly noContactLabel: string;
    readonly memorialConsentTitle: string;
    readonly memorialConsentSubtitle: string;
    readonly familyContactNameLabel: string;
    readonly familyRelationshipLabel: string;
    readonly familyPhoneLabel: string;
    readonly familyNotesLabel: string;
    readonly recordedAtLabel: string;
    readonly decisionSectionTitle: string;
    readonly decisionReasonLabel: string;
    readonly decisionReasonPlaceholder: string;
    readonly approveCta: string;
    readonly rejectCta: string;
    readonly flagCta: string;
    readonly actionSuccessNotice: string;
    readonly historyTitle: string;
    readonly historyEmpty: string;
    readonly kinds: Record<CommunityPostKind, string>;
    readonly statuses: Record<CommunityPostStatus, string>;
  };
  readonly reports: {
    readonly title: string;
    readonly subtitle: string;
    readonly filterStatusLabel: string;
    readonly filterReasonLabel: string;
    readonly allFilter: string;
    readonly refreshCta: string;
    readonly loading: string;
    readonly empty: string;
    readonly targetLabel: string;
    readonly reporterLabel: string;
    readonly anonymousReporter: string;
    readonly resolutionNoteLabel: string;
    readonly resolutionNotePlaceholder: string;
    readonly flagTargetCheckbox: string;
    readonly markUnderReviewCta: string;
    readonly resolveCta: string;
    readonly dismissCta: string;
    readonly updatedNotice: string;
    readonly statuses: Record<AbuseReportStatus, string>;
    readonly reasons: Record<AbuseReportReason, string>;
  };
  readonly claims: {
    readonly title: string;
    readonly subtitle: string;
    readonly filterStatusLabel: string;
    readonly allFilter: string;
    readonly refreshCta: string;
    readonly loading: string;
    readonly empty: string;
    readonly listingIdLabel: string;
    readonly claimantLabel: string;
    readonly evidenceLabel: string;
    readonly promotionNotice: string;
    readonly reviewNoteLabel: string;
    readonly reviewNotePlaceholder: string;
    readonly rejectReasonRequiredError: string;
    readonly approveCta: string;
    readonly rejectCta: string;
    readonly reviewedNotice: string;
    readonly statuses: Record<BusinessClaimStatus, string>;
  };
}

export interface AdminDashboardLabels {
  readonly subNavAriaLabel: string;
  readonly usersTab: string;
  readonly conditionsTab: string;
  readonly auditTab: string;
  readonly genericError: string;
  readonly requestIdLabel: string;
  readonly users: {
    readonly title: string;
    readonly subtitle: string;
    readonly searchPlaceholder: string;
    readonly filterRoleLabel: string;
    readonly filterStatusLabel: string;
    readonly allFilter: string;
    readonly inviteCta: string;
    readonly loading: string;
    readonly empty: string;
    readonly selfBadge: string;
    readonly changeRoleCta: string;
    readonly suspendCta: string;
    readonly activateCta: string;
    readonly selfSuspendDisabledHint: string;
    readonly roleModalTitle: string;
    readonly roleRevocationWarning: string;
    readonly roleSelectLabel: string;
    readonly reasonLabel: string;
    readonly reasonPlaceholder: string;
    readonly confirmCta: string;
    readonly cancelCta: string;
    readonly inviteModalTitle: string;
    readonly inviteEmailLabel: string;
    readonly inviteDisplayNameLabel: string;
    readonly inviteRoleLabel: string;
    readonly inviteSubmitCta: string;
    readonly inviteSuccessNotice: string;
    readonly roleUpdatedNotice: string;
    readonly statusUpdatedNotice: string;
    readonly previousPageCta: string;
    readonly nextPageCta: string;
    readonly pageLabel: string;
    readonly roles: Record<AssignableUserRole, string>;
    readonly statuses: Record<UserStatus, string>;
  };
  readonly conditions: {
    readonly title: string;
    readonly subtitle: string;
    readonly refreshUpstreamCta: string;
    readonly refreshingLabel: string;
    readonly loading: string;
    readonly manualOverrideBadge: string;
    readonly staleBadge: string;
    readonly liveBadge: string;
    readonly expiresAtLabel: string;
    readonly overrideReasonLabel: string;
    readonly overrideReasonPlaceholder: string;
    readonly severityLabel: string;
    readonly summaryRoLabel: string;
    readonly summaryEnLabel: string;
    readonly summaryItLabel: string;
    readonly ttlMinutesLabel: string;
    readonly advisoryNoteLabel: string;
    readonly temperatureLabel: string;
    readonly snowDepthLabel: string;
    readonly roadOpenLabel: string;
    readonly chainsRequiredLabel: string;
    readonly setOverrideCta: string;
    readonly clearOverrideCta: string;
    readonly overrideSetNotice: string;
    readonly overrideClearedNotice: string;
    readonly upstreamRefreshedNotice: string;
    readonly kinds: Record<ConditionKind, string>;
    readonly severities: Record<ConditionSeverity, string>;
  };
  readonly audit: {
    readonly title: string;
    readonly subtitle: string;
    readonly actionPlaceholder: string;
    readonly targetTypePlaceholder: string;
    readonly filterCta: string;
    readonly loading: string;
    readonly empty: string;
    readonly occurredAtLabel: string;
    readonly actorLabel: string;
    readonly actionLabel: string;
    readonly targetLabel: string;
    readonly correlationLabel: string;
    readonly previousPageCta: string;
    readonly nextPageCta: string;
    readonly pageLabel: string;
  };
}

export interface BillingDashboardLabels {
  readonly title: string;
  readonly subtitle: string;
  readonly stubBannerTitle: string;
  readonly stubBannerBody: string;
  readonly unavailableTitle: string;
  readonly unavailableBody: string;
  readonly plansSectionTitle: string;
  readonly emptyPlans: string;
  readonly subscriptionsSectionTitle: string;
  readonly emptySubscriptions: string;
  readonly vatIncludedLabel: string;
  readonly stubCheckoutDisabledCta: string;
  readonly periodEndLabel: string;
  readonly providerLabel: string;
  readonly targets: Record<PlanTarget, string>;
  readonly intervals: Record<BillingInterval, string>;
  readonly subscriptionStatuses: Record<SubscriptionStatus, string>;
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export interface DashboardDictionary {
  readonly media: MediaUploaderLabels;
  readonly openingHours: OpeningHoursEditorLabels;
  readonly shell: DashboardShellLabels;
  readonly owner: OwnerDashboardLabels;
  readonly ownerEditor: OwnerEditorLabels;
  readonly moderation: ModerationDashboardLabels;
  readonly admin: AdminDashboardLabels;
  readonly billing: BillingDashboardLabels;
}

const RO_DASHBOARD_DICTIONARY: DashboardDictionary = {
  media: {
    dropzoneTitle: 'Trage un fișier aici sau selectează din dispozitiv',
    dropzoneHint:
      'Formate acceptate: JPG, PNG, WebP, AVIF, PDF · Maxim 10 MB · Încărcare directă S3',
    chooseFileCta: 'Alege fișier',
    uploadingLabel: 'Se încarcă direct în stocare…',
    confirmingLabel: 'Se confirmă fișierul…',
    cancelUploadCta: 'Anulează',
    retryUploadCta: 'Reîncearcă',
    removeAssetCta: 'Șterge imaginea',
    removingLabel: 'Se șterge…',
    attachedBadge: 'Atașat',
    altTextLabel: 'Text alternativ (accesibilitate)',
    altTextPlaceholder: 'Descriere scurtă a imaginii (opțional)',
    invalidTypeError: 'Tipul de fișier nu este acceptat. Folosește JPG, PNG, WebP, AVIF sau PDF.',
    fileTooLargeError: 'Fișierul depășește limita maximă de 10 MB.',
    networkError: 'Încărcarea directă către stocarea media a eșuat (eroare rețea sau CORS).',
    abortedError: 'Încărcarea a fost anulată.',
    genericError: 'Nu am putut finaliza operațiunea media.',
    requestIdLabel: 'ID cerere',
  },
  openingHours: {
    sectionTitle: 'Program de funcționare',
    sectionSubtitle:
      'Configurează intervalele orare pentru fiecare zi (fus orar Europe/Bucharest).',
    days: {
      mon: 'Luni',
      tue: 'Marți',
      wed: 'Miercuri',
      thu: 'Joi',
      fri: 'Vineri',
      sat: 'Sâmbătă',
      sun: 'Duminică',
    },
    statusClosed: 'Închis',
    status24h: 'Deschis 24h',
    statusCustom: 'Interval orar',
    addRangeCta: '+ Interval',
    removeRangeCta: 'Elimină',
    openLabel: 'Deschidere',
    closeLabel: 'Închidere',
    noteLabel: 'Notă program (opțional)',
    notePlaceholder: 'Ex: În sărbători legale programul poate varia.',
    previewLabel: 'Previzualizare acum',
    previewOpenNow: 'Deschis acum',
    previewClosedNow: 'Închis acum',
    previewUnspecified: 'Program nespecificat',
    invalidRangeError: 'Ora de deschidere trebuie să fie mai devreme decât ora de închidere.',
  },
  shell: {
    portalEyebrow: 'Panou de control Borșa.ro',
    navAriaLabel: 'Navigare panou de control',
    ownerNav: 'Afacerile mele',
    moderationNav: 'Moderare',
    manageSectionHeading: 'Gestiune',
    manageBusinessesNav: 'Afaceri',
    managePlacesNav: 'Locuri & POI',
    manageArticlesNav: 'Articole & Taxonomii',
    manageEventsNav: 'Evenimente',
    adminNav: 'Administrare',
    billingNav: 'Abonamente & Facturare',
    accountLink: 'Contul meu',
    noAccessTitle: 'Acces restricționat în panoul de control',
    noAccessBody:
      'Contul tău are acces standard de membru. Pentru a gestiona o listare din director, revendică o afacere sau contactează echipa Borșa.ro.',
    backToAccountCta: 'Înapoi la contul meu',
  },
  owner: {
    title: 'Afacerile mele',
    subtitle:
      'Gestionează listările tale din Directorul Local, programul de funcționare și fotografiile.',
    loading: 'Se încarcă listările tale…',
    refreshCta: 'Actualizează',
    listingsSectionTitle: 'Listări administrate',
    emptyListings: 'Nu ai încă listări de afaceri atribuite contului tău.',
    browseDirectoryCta: 'Explorează Directorul Local',
    editCta: 'Editează',
    viewPublicCta: 'Vezi pagina publică',
    featuredBadge: 'Promovat',
    verifiedBadge: 'Verificat',
    claimsSectionTitle: 'Cererile mele de revendicare',
    emptyClaims: 'Nu ai cereri de revendicare trimise.',
    listingIdPrefix: 'Listare #',
    submittedAtLabel: 'Trimisă la',
    reviewedAtLabel: 'Analizată la',
    reviewNoteLabel: 'Notă moderator',
    businessStatuses: {
      draft: 'Ciornă',
      published: 'Publicat',
      suspended: 'Suspendat',
      archived: 'Arhivat',
    },
    businessTypes: {
      accommodation: 'Cazare',
      restaurant: 'Restaurant',
      cafe: 'Cafenea',
      producer: 'Producător local',
      rental: 'Închirieri',
      tour_guide: 'Ghidaj montan',
      shop: 'Magazin',
      wellness: 'Wellness & Spa',
      service: 'Servicii',
      other: 'Altele',
    },
    claimStatuses: {
      pending: 'În așteptare',
      approved: 'Aprobată',
      rejected: 'Respinsă',
      withdrawn: 'Retrasă',
    },
    genericError: 'Nu am putut încărca datele afacerilor tale.',
    requestIdLabel: 'ID cerere',
  },
  ownerEditor: {
    title: 'Editare listare',
    backToListingsCta: 'Înapoi la afacerile mele',
    viewPublicCta: 'Vezi pagina publică',
    loading: 'Se încarcă detaliile listării…',
    saveCta: 'Salvează modificările',
    savingCta: 'Se salvează…',
    savedNotice: 'Listarea a fost actualizată cu succes.',
    metadataSectionTitle: 'Informații generale & contact',
    translationsSectionTitle: 'Traduceri localizate (RO / EN / IT)',
    translationsHint:
      'Traducerea în limba română este principală; engleza și italiana sunt opționale.',
    mediaSectionTitle: 'Fotografie principală',
    mediaSectionHint: 'Încarcă o fotografie clară (încărcare directă în stocare S3/R2).',
    businessTypeLabel: 'Tip afacere',
    addressLabel: 'Adresă',
    phoneLabel: 'Telefon',
    emailLabel: 'Email contact',
    websiteLabel: 'Website',
    priceTierLabel: 'Nivel de preț',
    priceTierNone: 'Nespecificat',
    localeTabs: { ro: 'Română (RO)', en: 'English (EN)', it: 'Italiano (IT)' },
    nameLabel: 'Nume listare',
    shortDescriptionLabel: 'Descriere scurtă',
    descriptionLabel: 'Descriere completă',
    seoTitleLabel: 'Titlu SEO (opțional)',
    seoDescriptionLabel: 'Descriere SEO (opțional)',
    businessTypes: {
      accommodation: 'Cazare',
      restaurant: 'Restaurant',
      cafe: 'Cafenea',
      producer: 'Producător local',
      rental: 'Închirieri',
      tour_guide: 'Ghidaj montan',
      shop: 'Magazin',
      wellness: 'Wellness & Spa',
      service: 'Servicii',
      other: 'Altele',
    },
    businessStatuses: {
      draft: 'Ciornă',
      published: 'Publicat',
      suspended: 'Suspendat',
      archived: 'Arhivat',
    },
    genericError: 'Nu am putut salva modificările listării.',
    requestIdLabel: 'ID cerere',
  },
  moderation: {
    subNavAriaLabel: 'Secțiuni moderare',
    postsTab: 'Coadă postări',
    reportsTab: 'Raportări abuz',
    claimsTab: 'Revendicări firme',
    genericError: 'Operațiunea de moderare a eșuat.',
    requestIdLabel: 'ID cerere',
    posts: {
      title: 'Coadă de moderare — Comunitate',
      subtitle:
        'Analizează postările în așteptare sau semnalate, inclusiv consimțământul familiei pentru comemorări.',
      filterStatusLabel: 'Status',
      filterKindLabel: 'Tip postare',
      allFilter: 'Toate',
      refreshCta: 'Actualizează',
      loading: 'Se încarcă coada de moderare…',
      empty: 'Nu există postări în așteptare pentru filtrele selectate.',
      inspectCta: 'Inspectează',
      closeDrawerCta: 'Închide',
      authorLabel: 'Autor ID',
      contactSectionTitle: 'Date de contact autor (vizibile doar moderatorilor)',
      noContactLabel: 'Fără date de contact furnizate.',
      memorialConsentTitle: 'Verificare consimțământ familie (Comemorare)',
      memorialConsentSubtitle: 'Date confidențiale — nu se publică și nu se distribuie extern.',
      familyContactNameLabel: 'Persoană de contact familie',
      familyRelationshipLabel: 'Grad de rudenie',
      familyPhoneLabel: 'Telefon contact familie',
      familyNotesLabel: 'Note consimțământ',
      recordedAtLabel: 'Înregistrat la',
      decisionSectionTitle: 'Decizie de moderare',
      decisionReasonLabel: 'Motiv / note decizie',
      decisionReasonPlaceholder:
        'Explică motivul deciziei (recomandat pentru respingere/semnalare)…',
      approveCta: 'Aprobă & Publică',
      rejectCta: 'Respinge',
      flagCta: 'Semnalează',
      actionSuccessNotice: 'Decizia de moderare a fost înregistrată.',
      historyTitle: 'Istoric decizii',
      historyEmpty: 'Nicio decizie anterioară pentru această postare.',
      kinds: {
        small_ad: 'Mică publicitate',
        memorial: 'Comemorare',
        lost_found: 'Pierdute & Găsite',
      },
      statuses: {
        draft: 'Ciornă',
        pending_review: 'În așteptare',
        published: 'Publicată',
        rejected: 'Respinsă',
        flagged: 'Semnalată',
        archived: 'Arhivată',
      },
    },
    reports: {
      title: 'Raportări de abuz',
      subtitle: 'Triere și soluționare a raportărilor trimise de utilizatori.',
      filterStatusLabel: 'Status raportare',
      filterReasonLabel: 'Motiv',
      allFilter: 'Toate',
      refreshCta: 'Actualizează',
      loading: 'Se încarcă raportările…',
      empty: 'Nu există raportări pentru filtrele selectate.',
      targetLabel: 'Țintă',
      reporterLabel: 'Raportat de',
      anonymousReporter: 'Anonim',
      resolutionNoteLabel: 'Notă de soluționare (audit)',
      resolutionNotePlaceholder: 'Documentează acțiunea întreprinsă…',
      flagTargetCheckbox: 'Semnalează și postarea vizată',
      markUnderReviewCta: 'Preia în analiză',
      resolveCta: 'Rezolvă (acțiune aplicată)',
      dismissCta: 'Respinge raportarea',
      updatedNotice: 'Raportarea a fost actualizată.',
      statuses: {
        open: 'Deschisă',
        under_review: 'În analiză',
        resolved_action_taken: 'Rezolvată',
        dismissed: 'Respinsă',
      },
      reasons: {
        spam: 'Spam',
        harassment: 'Hărțuire',
        misinformation: 'Dezinformare',
        inappropriate: 'Conținut inadecvat',
        privacy_violation: 'Încălcare confidențialitate',
        scam: 'Fraudă / Înșelătorie',
        other: 'Altele',
      },
    },
    claims: {
      title: 'Cereri de revendicare firme',
      subtitle: 'Verifică dovezile de proprietate înainte de aprobare.',
      filterStatusLabel: 'Status cerere',
      allFilter: 'Toate',
      refreshCta: 'Actualizează',
      loading: 'Se încarcă cererile de revendicare…',
      empty: 'Nu există cereri de revendicare pentru filtrele selectate.',
      listingIdLabel: 'Listare #',
      claimantLabel: 'Solicitant ID #',
      evidenceLabel: 'Dovadă / notă solicitant',
      promotionNotice:
        'Atenție: Aprobarea atribuie proprietatea listării și promovează automat utilizatorul din rolul «member» în «business_owner» în aceeași tranzacție.',
      reviewNoteLabel: 'Notă verificare',
      reviewNotePlaceholder: 'Motivul aprobării sau respingerii (obligatoriu la respingere)…',
      rejectReasonRequiredError: 'Te rugăm să introduci un motiv clar pentru respingerea cererii.',
      approveCta: 'Aprobă revendicarea',
      rejectCta: 'Respinge',
      reviewedNotice: 'Cererea de revendicare a fost procesată.',
      statuses: {
        pending: 'În așteptare',
        approved: 'Aprobată',
        rejected: 'Respinsă',
        withdrawn: 'Retrasă',
      },
    },
  },
  admin: {
    subNavAriaLabel: 'Secțiuni administrare',
    usersTab: 'Utilizatori & Roluri',
    conditionsTab: 'Condiții Live (Override)',
    auditTab: 'Jurnal Audit',
    genericError: 'Operațiunea de administrare a eșuat.',
    requestIdLabel: 'ID cerere',
    users: {
      title: 'Utilizatori, Roluri & Invitații',
      subtitle:
        'Administrează conturile platformei, atribuie roluri și emite invitații securizate.',
      searchPlaceholder: 'Caută după nume sau email…',
      filterRoleLabel: 'Rol',
      filterStatusLabel: 'Status',
      allFilter: 'Toate',
      inviteCta: '+ Invită utilizator',
      loading: 'Se încarcă utilizatorii…',
      empty: 'Niciun utilizator găsit pentru filtrele curente.',
      selfBadge: 'Contul tău',
      changeRoleCta: 'Schimbă rolul',
      suspendCta: 'Suspendă',
      activateCta: 'Reactivează',
      selfSuspendDisabledHint: 'Nu îți poți suspenda propriul cont de administrator.',
      roleModalTitle: 'Modificare rol utilizator',
      roleRevocationWarning:
        'Atenție: Schimbarea rolului revocă imediat toate sesiunile active ale acestui utilizator.',
      roleSelectLabel: 'Rol nou',
      reasonLabel: 'Motiv (pentru jurnalul de audit)',
      reasonPlaceholder: 'Ex: Promovare moderator comunitate…',
      confirmCta: 'Confirmă',
      cancelCta: 'Anulează',
      inviteModalTitle: 'Invită utilizator / administrator',
      inviteEmailLabel: 'Email',
      inviteDisplayNameLabel: 'Nume afișat',
      inviteRoleLabel: 'Rol atribuit',
      inviteSubmitCta: 'Trimite invitația',
      inviteSuccessNotice: 'Invitația a fost creată și trimisă cu succes.',
      roleUpdatedNotice: 'Rolul utilizatorului a fost actualizat și sesiunile au fost revocate.',
      statusUpdatedNotice: 'Statusul contului a fost actualizat.',
      previousPageCta: 'Anterioara',
      nextPageCta: 'Următoarea',
      pageLabel: 'Pagina',
      roles: {
        member: 'Membru',
        contributor: 'Contributor',
        business_owner: 'Proprietar afacere',
        moderator: 'Moderator',
        admin: 'Administrator',
      },
      statuses: {
        active: 'Activ',
        pending_verification: 'Verificare în așteptare',
        suspended: 'Suspendat',
      },
    },
    conditions: {
      title: 'Override manual — Condiții Live',
      subtitle: 'Suprascrie temporar alertele pentru Vreme, Zăpadă sau Pasul Prislop (DN18).',
      refreshUpstreamCta: 'Reîmprospătează din surse externe',
      refreshingLabel: 'Se actualizează…',
      loading: 'Se încarcă snapshot-urile curente…',
      manualOverrideBadge: 'Override manual activ',
      staleBadge: 'Date expirate (stale)',
      liveBadge: 'Automat live',
      expiresAtLabel: 'Expiră la (Europe/Bucharest)',
      overrideReasonLabel: 'Motiv override (audit)',
      overrideReasonPlaceholder: 'Ex: Alertă Salvamont — viscol puternic pe DN18',
      severityLabel: 'Severitate',
      summaryRoLabel: 'Rezumat RO',
      summaryEnLabel: 'Rezumat EN (opțional)',
      summaryItLabel: 'Rezumat IT (opțional)',
      ttlMinutesLabel: 'Durată override (minute)',
      advisoryNoteLabel: 'Notă avertizare (opțional)',
      temperatureLabel: 'Temperatură (°C)',
      snowDepthLabel: 'Strat zăpadă (cm)',
      roadOpenLabel: 'Drum deschis (DN18)',
      chainsRequiredLabel: 'Lanțuri obligatorii',
      setOverrideCta: 'Aplică override manual',
      clearOverrideCta: 'Elimină override',
      overrideSetNotice: 'Override-ul manual a fost activat.',
      overrideClearedNotice: 'Override-ul manual a fost eliminat și datele au fost reîmprospătate.',
      upstreamRefreshedNotice: 'Datele din sursele externe au fost reîmprospătate.',
      kinds: {
        weather: 'Vreme Borșa',
        snow: 'Zăpadă & Pârtii',
        road_prislop: 'Pasul Prislop (DN18)',
      },
      severities: {
        normal: 'Normal',
        advisory: 'Informare',
        warning: 'Avertizare',
        critical: 'Critic / Pericol',
      },
    },
    audit: {
      title: 'Jurnal Audit (Imutabil)',
      subtitle: 'Evenimente de securitate, moderare, proprietate și modificări de permisiuni.',
      actionPlaceholder: 'Filtrează după acțiune (ex: user.role_changed)',
      targetTypePlaceholder: 'Tip țintă (ex: user, community_post)',
      filterCta: 'Filtrează',
      loading: 'Se încarcă jurnalul de audit…',
      empty: 'Nu există înregistrări pentru filtrele curente.',
      occurredAtLabel: 'Data (Europe/Bucharest)',
      actorLabel: 'Actor',
      actionLabel: 'Acțiune',
      targetLabel: 'Țintă',
      correlationLabel: 'Request ID',
      previousPageCta: 'Anterioara',
      nextPageCta: 'Următoarea',
      pageLabel: 'Pagina',
    },
  },
  billing: {
    title: 'Abonamente & Facturare',
    subtitle: 'Planuri disponibile pentru promovarea afacerilor și susținerea portalului Borșa.ro.',
    stubBannerTitle: 'Mod previzualizare (Stub)',
    stubBannerBody:
      'Procesarea plăților online (Stripe / Netopia / EuPlătesc) este în mod demonstrativ. Activarea plăților live va fi disponibilă într-o etapă ulterioară.',
    unavailableTitle: 'Facturarea este dezactivată pe server',
    unavailableBody:
      'Modulul de facturare nu este activat în configurația curentă a serverului API (BILLING_ENABLED=false).',
    plansSectionTitle: 'Planuri disponibile',
    emptyPlans: 'Nu există planuri active configurate momentan.',
    subscriptionsSectionTitle: 'Abonamentele tale',
    emptySubscriptions: 'Nu ai niciun abonament activ în acest moment.',
    vatIncludedLabel: 'TVA',
    stubCheckoutDisabledCta: 'Checkout indisponibil în modul stub',
    periodEndLabel: 'Valabil până la',
    providerLabel: 'Procesator',
    targets: {
      business_featured: 'Promovare Afacere',
      small_ad_pack: 'Pachet Mică Publicitate',
      supporter: 'Susținător Borșa.ro',
    },
    intervals: {
      month: '/ lună',
      year: '/ an',
      one_time: 'plată unică',
    },
    subscriptionStatuses: {
      pending: 'În așteptare',
      active: 'Activ',
      past_due: 'Restant',
      canceled: 'Anulat',
      expired: 'Expirat',
    },
    genericError: 'Nu am putut încărca datele de facturare.',
    requestIdLabel: 'ID cerere',
  },
};

const EN_DASHBOARD_DICTIONARY: DashboardDictionary = {
  media: {
    dropzoneTitle: 'Drop a file here or browse your device',
    dropzoneHint: 'Accepted: JPG, PNG, WebP, AVIF, PDF · Max 10 MB · Direct-to-S3 upload',
    chooseFileCta: 'Choose file',
    uploadingLabel: 'Uploading directly to storage…',
    confirmingLabel: 'Confirming upload…',
    cancelUploadCta: 'Cancel',
    retryUploadCta: 'Retry',
    removeAssetCta: 'Remove image',
    removingLabel: 'Removing…',
    attachedBadge: 'Attached',
    altTextLabel: 'Alt text (accessibility)',
    altTextPlaceholder: 'Short image description (optional)',
    invalidTypeError: 'Unsupported file type. Please use JPG, PNG, WebP, AVIF, or PDF.',
    fileTooLargeError: 'File exceeds the 10 MB maximum size limit.',
    networkError: 'Direct upload to media storage failed (network or CORS error).',
    abortedError: 'Upload was cancelled.',
    genericError: 'Could not complete the media operation.',
    requestIdLabel: 'Request ID',
  },
  openingHours: {
    sectionTitle: 'Opening Hours',
    sectionSubtitle: 'Configure daily opening intervals (Europe/Bucharest timezone).',
    days: {
      mon: 'Monday',
      tue: 'Tuesday',
      wed: 'Wednesday',
      thu: 'Thursday',
      fri: 'Friday',
      sat: 'Saturday',
      sun: 'Sunday',
    },
    statusClosed: 'Closed',
    status24h: 'Open 24h',
    statusCustom: 'Custom hours',
    addRangeCta: '+ Interval',
    removeRangeCta: 'Remove',
    openLabel: 'Opens',
    closeLabel: 'Closes',
    noteLabel: 'Schedule note (optional)',
    notePlaceholder: 'e.g., Holiday hours may vary.',
    previewLabel: 'Live preview',
    previewOpenNow: 'Open now',
    previewClosedNow: 'Closed now',
    previewUnspecified: 'Hours unspecified',
    invalidRangeError: 'Opening time must be earlier than closing time.',
  },
  shell: {
    portalEyebrow: 'Borșa.ro Control Panel',
    navAriaLabel: 'Dashboard navigation',
    ownerNav: 'My Businesses',
    moderationNav: 'Moderation',
    manageSectionHeading: 'Management',
    manageBusinessesNav: 'Businesses',
    managePlacesNav: 'Places & POIs',
    manageArticlesNav: 'Articles & Taxonomies',
    manageEventsNav: 'Events',
    adminNav: 'Administration',
    billingNav: 'Subscriptions & Billing',
    accountLink: 'My Account',
    noAccessTitle: 'No dashboard access assigned',
    noAccessBody:
      'Your account currently has standard member permissions. To manage a directory listing, submit a business claim or contact the Borșa.ro team.',
    backToAccountCta: 'Back to My Account',
  },
  owner: {
    title: 'My Businesses',
    subtitle: 'Manage your Local Directory listings, opening hours, and photos.',
    loading: 'Loading your listings…',
    refreshCta: 'Refresh',
    listingsSectionTitle: 'Managed listings',
    emptyListings: 'No business listings are currently assigned to your account.',
    browseDirectoryCta: 'Browse Local Directory',
    editCta: 'Edit',
    viewPublicCta: 'View public page',
    featuredBadge: 'Featured',
    verifiedBadge: 'Verified',
    claimsSectionTitle: 'My ownership claims',
    emptyClaims: 'You have not submitted any business claim requests.',
    listingIdPrefix: 'Listing #',
    submittedAtLabel: 'Submitted',
    reviewedAtLabel: 'Reviewed',
    reviewNoteLabel: 'Moderator note',
    businessStatuses: {
      draft: 'Draft',
      published: 'Published',
      suspended: 'Suspended',
      archived: 'Archived',
    },
    businessTypes: {
      accommodation: 'Accommodation',
      restaurant: 'Restaurant',
      cafe: 'Cafe',
      producer: 'Local Producer',
      rental: 'Rentals',
      tour_guide: 'Mountain Guide',
      shop: 'Shop',
      wellness: 'Wellness & Spa',
      service: 'Services',
      other: 'Other',
    },
    claimStatuses: {
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      withdrawn: 'Withdrawn',
    },
    genericError: 'Could not load your business listings.',
    requestIdLabel: 'Request ID',
  },
  ownerEditor: {
    title: 'Edit Listing',
    backToListingsCta: 'Back to My Businesses',
    viewPublicCta: 'View public page',
    loading: 'Loading listing details…',
    saveCta: 'Save changes',
    savingCta: 'Saving…',
    savedNotice: 'Listing updated successfully.',
    metadataSectionTitle: 'General info & contact',
    translationsSectionTitle: 'Localized translations (RO / EN / IT)',
    translationsHint: 'Romanian is the primary locale; English and Italian are optional.',
    mediaSectionTitle: 'Cover photo',
    mediaSectionHint: 'Upload a high-clarity cover photo directly to S3/R2 storage.',
    businessTypeLabel: 'Business type',
    addressLabel: 'Address',
    phoneLabel: 'Phone',
    emailLabel: 'Contact email',
    websiteLabel: 'Website',
    priceTierLabel: 'Price tier',
    priceTierNone: 'Unspecified',
    localeTabs: { ro: 'Română (RO)', en: 'English (EN)', it: 'Italiano (IT)' },
    nameLabel: 'Listing name',
    shortDescriptionLabel: 'Short description',
    descriptionLabel: 'Full description',
    seoTitleLabel: 'SEO title (optional)',
    seoDescriptionLabel: 'SEO description (optional)',
    businessTypes: {
      accommodation: 'Accommodation',
      restaurant: 'Restaurant',
      cafe: 'Cafe',
      producer: 'Local Producer',
      rental: 'Rentals',
      tour_guide: 'Mountain Guide',
      shop: 'Shop',
      wellness: 'Wellness & Spa',
      service: 'Services',
      other: 'Other',
    },
    businessStatuses: {
      draft: 'Draft',
      published: 'Published',
      suspended: 'Suspended',
      archived: 'Archived',
    },
    genericError: 'Could not save listing changes.',
    requestIdLabel: 'Request ID',
  },
  moderation: {
    subNavAriaLabel: 'Moderation sections',
    postsTab: 'Posts Queue',
    reportsTab: 'Abuse Reports',
    claimsTab: 'Business Claims',
    genericError: 'Moderation request failed.',
    requestIdLabel: 'Request ID',
    posts: {
      title: 'Community Moderation Queue',
      subtitle: 'Review pending and flagged posts, including memorial family-consent verification.',
      filterStatusLabel: 'Status',
      filterKindLabel: 'Post type',
      allFilter: 'All',
      refreshCta: 'Refresh',
      loading: 'Loading moderation queue…',
      empty: 'No posts awaiting review for the selected filters.',
      inspectCta: 'Inspect',
      closeDrawerCta: 'Close',
      authorLabel: 'Author ID',
      contactSectionTitle: 'Author contact details (moderators only)',
      noContactLabel: 'No contact details provided.',
      memorialConsentTitle: 'Family consent verification (Memorial)',
      memorialConsentSubtitle: 'Confidential verification metadata — never exposed publicly.',
      familyContactNameLabel: 'Family contact name',
      familyRelationshipLabel: 'Relationship',
      familyPhoneLabel: 'Family contact phone',
      familyNotesLabel: 'Consent notes',
      recordedAtLabel: 'Recorded at',
      decisionSectionTitle: 'Moderation decision',
      decisionReasonLabel: 'Reason / notes',
      decisionReasonPlaceholder: 'Explain the moderation decision (recommended for reject/flag)…',
      approveCta: 'Approve & Publish',
      rejectCta: 'Reject',
      flagCta: 'Flag',
      actionSuccessNotice: 'Moderation decision recorded.',
      historyTitle: 'Decision history',
      historyEmpty: 'No prior decisions for this post.',
      kinds: {
        small_ad: 'Small Ad',
        memorial: 'Memorial',
        lost_found: 'Lost & Found',
      },
      statuses: {
        draft: 'Draft',
        pending_review: 'Pending Review',
        published: 'Published',
        rejected: 'Rejected',
        flagged: 'Flagged',
        archived: 'Archived',
      },
    },
    reports: {
      title: 'Abuse Reports',
      subtitle: 'Triage and resolve user-submitted abuse reports.',
      filterStatusLabel: 'Report status',
      filterReasonLabel: 'Reason',
      allFilter: 'All',
      refreshCta: 'Refresh',
      loading: 'Loading abuse reports…',
      empty: 'No abuse reports match the selected filters.',
      targetLabel: 'Target',
      reporterLabel: 'Reporter',
      anonymousReporter: 'Anonymous',
      resolutionNoteLabel: 'Resolution note (audit-logged)',
      resolutionNotePlaceholder: 'Document the review outcome…',
      flagTargetCheckbox: 'Also flag the target post',
      markUnderReviewCta: 'Mark Under Review',
      resolveCta: 'Resolve (Action Taken)',
      dismissCta: 'Dismiss Report',
      updatedNotice: 'Abuse report updated.',
      statuses: {
        open: 'Open',
        under_review: 'Under Review',
        resolved_action_taken: 'Resolved',
        dismissed: 'Dismissed',
      },
      reasons: {
        spam: 'Spam',
        harassment: 'Harassment',
        misinformation: 'Misinformation',
        inappropriate: 'Inappropriate',
        privacy_violation: 'Privacy Violation',
        scam: 'Scam',
        other: 'Other',
      },
    },
    claims: {
      title: 'Business Claim Requests',
      subtitle: 'Verify ownership evidence before approving or rejecting claims.',
      filterStatusLabel: 'Claim status',
      allFilter: 'All',
      refreshCta: 'Refresh',
      loading: 'Loading business claims…',
      empty: 'No business claims match the selected filters.',
      listingIdLabel: 'Listing #',
      claimantLabel: 'Claimant ID #',
      evidenceLabel: 'Evidence / note',
      promotionNotice:
        'Note: Approving assigns listing ownership and transactionally promotes a "member" user to "business_owner".',
      reviewNoteLabel: 'Review note',
      reviewNotePlaceholder: 'Reason for approval or rejection (required when rejecting)…',
      rejectReasonRequiredError: 'Please provide a clear reason when rejecting a claim.',
      approveCta: 'Approve Claim',
      rejectCta: 'Reject',
      reviewedNotice: 'Business claim reviewed.',
      statuses: {
        pending: 'Pending',
        approved: 'Approved',
        rejected: 'Rejected',
        withdrawn: 'Withdrawn',
      },
    },
  },
  admin: {
    subNavAriaLabel: 'Administration sections',
    usersTab: 'Users & Roles',
    conditionsTab: 'Live Conditions Override',
    auditTab: 'Audit Log',
    genericError: 'Administration request failed.',
    requestIdLabel: 'Request ID',
    users: {
      title: 'Users, Roles & Invitations',
      subtitle: 'Manage platform accounts, assign roles, and issue short-lived invitations.',
      searchPlaceholder: 'Search by name or email…',
      filterRoleLabel: 'Role',
      filterStatusLabel: 'Status',
      allFilter: 'All',
      inviteCta: '+ Invite User',
      loading: 'Loading users…',
      empty: 'No users found matching your filters.',
      selfBadge: 'Your account',
      changeRoleCta: 'Change Role',
      suspendCta: 'Suspend',
      activateCta: 'Activate',
      selfSuspendDisabledHint: 'You cannot suspend your own administrator account.',
      roleModalTitle: 'Change User Role',
      roleRevocationWarning:
        'Warning: Changing a user role immediately revokes all of their active sessions.',
      roleSelectLabel: 'New role',
      reasonLabel: 'Reason (audit log)',
      reasonPlaceholder: 'e.g., Promoted to community moderator…',
      confirmCta: 'Confirm',
      cancelCta: 'Cancel',
      inviteModalTitle: 'Invite User / Admin',
      inviteEmailLabel: 'Email',
      inviteDisplayNameLabel: 'Display name',
      inviteRoleLabel: 'Assigned role',
      inviteSubmitCta: 'Send Invitation',
      inviteSuccessNotice: 'Invitation created and dispatched successfully.',
      roleUpdatedNotice: 'User role updated and active sessions revoked.',
      statusUpdatedNotice: 'Account status updated.',
      previousPageCta: 'Previous',
      nextPageCta: 'Next',
      pageLabel: 'Page',
      roles: {
        member: 'Member',
        contributor: 'Contributor',
        business_owner: 'Business Owner',
        moderator: 'Moderator',
        admin: 'Administrator',
      },
      statuses: {
        active: 'Active',
        pending_verification: 'Pending Verification',
        suspended: 'Suspended',
      },
    },
    conditions: {
      title: 'Manual Live-Conditions Overrides',
      subtitle: 'Temporarily override Weather, Snow, or Pasul Prislop (DN18) live snapshots.',
      refreshUpstreamCta: 'Refresh from upstream',
      refreshingLabel: 'Refreshing…',
      loading: 'Loading live snapshots…',
      manualOverrideBadge: 'Manual override active',
      staleBadge: 'Stale data',
      liveBadge: 'Automatic live',
      expiresAtLabel: 'Expires at (Europe/Bucharest)',
      overrideReasonLabel: 'Override reason (audit)',
      overrideReasonPlaceholder: 'e.g., Salvamont alert — heavy blizzard on DN18',
      severityLabel: 'Severity',
      summaryRoLabel: 'Summary RO',
      summaryEnLabel: 'Summary EN (optional)',
      summaryItLabel: 'Summary IT (optional)',
      ttlMinutesLabel: 'Override TTL (minutes)',
      advisoryNoteLabel: 'Advisory note (optional)',
      temperatureLabel: 'Temperature (°C)',
      snowDepthLabel: 'Snow depth (cm)',
      roadOpenLabel: 'Road open (DN18)',
      chainsRequiredLabel: 'Snow chains required',
      setOverrideCta: 'Set Manual Override',
      clearOverrideCta: 'Clear Override',
      overrideSetNotice: 'Manual override activated.',
      overrideClearedNotice: 'Manual override cleared and refreshed from upstream.',
      upstreamRefreshedNotice: 'Live conditions refreshed from upstream.',
      kinds: {
        weather: 'Borșa Weather',
        snow: 'Snow & Slopes',
        road_prislop: 'Pasul Prislop (DN18)',
      },
      severities: {
        normal: 'Normal',
        advisory: 'Advisory',
        warning: 'Warning',
        critical: 'Critical',
      },
    },
    audit: {
      title: 'Immutable Audit Log',
      subtitle: 'Accountability trail for security, moderation, ownership, and role changes.',
      actionPlaceholder: 'Filter by action (e.g., user.role_changed)',
      targetTypePlaceholder: 'Target type (e.g., user, community_post)',
      filterCta: 'Filter',
      loading: 'Loading audit logs…',
      empty: 'No audit log entries match your filters.',
      occurredAtLabel: 'Occurred (Europe/Bucharest)',
      actorLabel: 'Actor',
      actionLabel: 'Action',
      targetLabel: 'Target',
      correlationLabel: 'Request ID',
      previousPageCta: 'Previous',
      nextPageCta: 'Next',
      pageLabel: 'Page',
    },
  },
  billing: {
    title: 'Subscriptions & Billing',
    subtitle: 'Available plans for promoting local businesses and supporting Borșa.ro.',
    stubBannerTitle: 'Preview Mode (Stub)',
    stubBannerBody:
      'Online payment gateways (Stripe / Netopia / EuPlătesc) are running in stub mode. Live checkout will be enabled in a future release.',
    unavailableTitle: 'Billing is unavailable on the server',
    unavailableBody:
      'The billing module is currently disabled in the backend API configuration (BILLING_ENABLED=false).',
    plansSectionTitle: 'Available Plans',
    emptyPlans: 'No active plans are configured yet.',
    subscriptionsSectionTitle: 'Your Subscriptions',
    emptySubscriptions: 'You have no active subscriptions.',
    vatIncludedLabel: 'VAT',
    stubCheckoutDisabledCta: 'Checkout unavailable in stub mode',
    periodEndLabel: 'Current period ends',
    providerLabel: 'Provider',
    targets: {
      business_featured: 'Featured Business',
      small_ad_pack: 'Small Ads Pack',
      supporter: 'Borșa.ro Supporter',
    },
    intervals: {
      month: '/ month',
      year: '/ year',
      one_time: 'one-time',
    },
    subscriptionStatuses: {
      pending: 'Pending',
      active: 'Active',
      past_due: 'Past Due',
      canceled: 'Canceled',
      expired: 'Expired',
    },
    genericError: 'Could not load billing information.',
    requestIdLabel: 'Request ID',
  },
};

const IT_DASHBOARD_DICTIONARY: DashboardDictionary = {
  media: {
    dropzoneTitle: 'Trascina un file qui o seleziona dal dispositivo',
    dropzoneHint: 'Formati: JPG, PNG, WebP, AVIF, PDF · Max 10 MB · Caricamento diretto S3',
    chooseFileCta: 'Scegli file',
    uploadingLabel: 'Caricamento diretto in corso…',
    confirmingLabel: 'Conferma file…',
    cancelUploadCta: 'Annulla',
    retryUploadCta: 'Riprova',
    removeAssetCta: 'Rimuovi immagine',
    removingLabel: 'Rimozione…',
    attachedBadge: 'Allegato',
    altTextLabel: 'Testo alternativo (accessibilità)',
    altTextPlaceholder: 'Breve descrizione dell’immagine (opzionale)',
    invalidTypeError: 'Formato non supportato. Usa JPG, PNG, WebP, AVIF o PDF.',
    fileTooLargeError: 'Il file supera il limite massimo di 10 MB.',
    networkError: 'Caricamento diretto non riuscito (errore di rete o CORS).',
    abortedError: 'Caricamento annullato.',
    genericError: 'Impossibile completare l’operazione media.',
    requestIdLabel: 'ID richiesta',
  },
  openingHours: {
    sectionTitle: 'Orari di apertura',
    sectionSubtitle: 'Configura gli orari giornalieri (fuso orario Europe/Bucharest).',
    days: {
      mon: 'Lunedì',
      tue: 'Martedì',
      wed: 'Mercoledì',
      thu: 'Giovedì',
      fri: 'Venerdì',
      sat: 'Sabato',
      sun: 'Domenica',
    },
    statusClosed: 'Chiuso',
    status24h: 'Aperto 24h',
    statusCustom: 'Orario personalizzato',
    addRangeCta: '+ Fascia',
    removeRangeCta: 'Rimuovi',
    openLabel: 'Apertura',
    closeLabel: 'Chiusura',
    noteLabel: 'Nota orari (opzionale)',
    notePlaceholder: 'Es: Nei giorni festivi gli orari possono variare.',
    previewLabel: 'Anteprima attuale',
    previewOpenNow: 'Aperto ora',
    previewClosedNow: 'Chiuso ora',
    previewUnspecified: 'Orari non specificati',
    invalidRangeError: 'L’orario di apertura deve essere precedente a quello di chiusura.',
  },
  shell: {
    portalEyebrow: 'Pannello di controllo Borșa.ro',
    navAriaLabel: 'Navigazione pannello',
    ownerNav: 'Le mie attività',
    moderationNav: 'Moderazione',
    manageSectionHeading: 'Gestione',
    manageBusinessesNav: 'Attività',
    managePlacesNav: 'Luoghi & POI',
    manageArticlesNav: 'Articoli & Tassonomie',
    manageEventsNav: 'Eventi',
    adminNav: 'Amministrazione',
    billingNav: 'Abbonamenti & Fatturazione',
    accountLink: 'Il mio account',
    noAccessTitle: 'Accesso al pannello non abilitato',
    noAccessBody:
      'Il tuo account dispone di permessi standard. Per gestire un’attività, invia una richiesta di rivendicazione o contatta il team Borșa.ro.',
    backToAccountCta: 'Torna al mio account',
  },
  owner: {
    title: 'Le mie attività',
    subtitle: 'Gestisci le tue schede nella Directory Locale, gli orari e le fotografie.',
    loading: 'Caricamento attività…',
    refreshCta: 'Aggiorna',
    listingsSectionTitle: 'Attività gestite',
    emptyListings: 'Nessuna attività è ancora associata al tuo account.',
    browseDirectoryCta: 'Esplora la Directory Locale',
    editCta: 'Modifica',
    viewPublicCta: 'Vedi pagina pubblica',
    featuredBadge: 'In evidenza',
    verifiedBadge: 'Verificata',
    claimsSectionTitle: 'Le mie richieste di rivendicazione',
    emptyClaims: 'Non hai inviato richieste di rivendicazione.',
    listingIdPrefix: 'Scheda #',
    submittedAtLabel: 'Inviata il',
    reviewedAtLabel: 'Esaminata il',
    reviewNoteLabel: 'Nota moderatore',
    businessStatuses: {
      draft: 'Bozza',
      published: 'Pubblicata',
      suspended: 'Sospesa',
      archived: 'Archiviata',
    },
    businessTypes: {
      accommodation: 'Alloggio',
      restaurant: 'Ristorante',
      cafe: 'Caffetteria',
      producer: 'Produttore locale',
      rental: 'Noleggio',
      tour_guide: 'Guida alpina',
      shop: 'Negozio',
      wellness: 'Wellness & Spa',
      service: 'Servizi',
      other: 'Altro',
    },
    claimStatuses: {
      pending: 'In attesa',
      approved: 'Approvata',
      rejected: 'Respinta',
      withdrawn: 'Ritirata',
    },
    genericError: 'Impossibile caricare le tue attività.',
    requestIdLabel: 'ID richiesta',
  },
  ownerEditor: {
    title: 'Modifica attività',
    backToListingsCta: 'Torna alle mie attività',
    viewPublicCta: 'Vedi pagina pubblica',
    loading: 'Caricamento dettagli attività…',
    saveCta: 'Salva modifiche',
    savingCta: 'Salvataggio…',
    savedNotice: 'Attività aggiornata con successo.',
    metadataSectionTitle: 'Informazioni generali & contatti',
    translationsSectionTitle: 'Traduzioni localizzate (RO / EN / IT)',
    translationsHint: 'Il rumeno è la lingua principale; inglese e italiano sono opzionali.',
    mediaSectionTitle: 'Foto principale',
    mediaSectionHint: 'Carica un’immagine nitida direttamente su storage S3/R2.',
    businessTypeLabel: 'Tipo di attività',
    addressLabel: 'Indirizzo',
    phoneLabel: 'Telefono',
    emailLabel: 'Email di contatto',
    websiteLabel: 'Sito web',
    priceTierLabel: 'Fascia di prezzo',
    priceTierNone: 'Non specificata',
    localeTabs: { ro: 'Română (RO)', en: 'English (EN)', it: 'Italiano (IT)' },
    nameLabel: 'Nome attività',
    shortDescriptionLabel: 'Descrizione breve',
    descriptionLabel: 'Descrizione completa',
    seoTitleLabel: 'Titolo SEO (opzionale)',
    seoDescriptionLabel: 'Descrizione SEO (opzionale)',
    businessTypes: {
      accommodation: 'Alloggio',
      restaurant: 'Ristorante',
      cafe: 'Caffetteria',
      producer: 'Produttore locale',
      rental: 'Noleggio',
      tour_guide: 'Guida alpina',
      shop: 'Negozio',
      wellness: 'Wellness & Spa',
      service: 'Servizi',
      other: 'Altro',
    },
    businessStatuses: {
      draft: 'Bozza',
      published: 'Pubblicata',
      suspended: 'Sospesa',
      archived: 'Archiviata',
    },
    genericError: 'Impossibile salvare le modifiche.',
    requestIdLabel: 'ID richiesta',
  },
  moderation: {
    subNavAriaLabel: 'Sezioni moderazione',
    postsTab: 'Coda annunci',
    reportsTab: 'Segnalazioni',
    claimsTab: 'Rivendicazioni',
    genericError: 'Operazione di moderazione non riuscita.',
    requestIdLabel: 'ID richiesta',
    posts: {
      title: 'Coda di moderazione — Comunità',
      subtitle:
        'Esamina gli annunci in attesa o segnalati, incluso il consenso familiare per i necrologi.',
      filterStatusLabel: 'Stato',
      filterKindLabel: 'Tipo',
      allFilter: 'Tutti',
      refreshCta: 'Aggiorna',
      loading: 'Caricamento coda…',
      empty: 'Nessun annuncio in attesa per i filtri selezionati.',
      inspectCta: 'Ispeziona',
      closeDrawerCta: 'Chiudi',
      authorLabel: 'ID Autore',
      contactSectionTitle: 'Contatti autore (solo moderatori)',
      noContactLabel: 'Nessun contatto fornito.',
      memorialConsentTitle: 'Verifica consenso familiare (Commemorazione)',
      memorialConsentSubtitle: 'Dati riservati — mai esposti pubblicamente.',
      familyContactNameLabel: 'Contatto familiare',
      familyRelationshipLabel: 'Grado di parentela',
      familyPhoneLabel: 'Telefono familiare',
      familyNotesLabel: 'Note consenso',
      recordedAtLabel: 'Registrato il',
      decisionSectionTitle: 'Decisione di moderazione',
      decisionReasonLabel: 'Motivo / note',
      decisionReasonPlaceholder: 'Specifica il motivo della decisione…',
      approveCta: 'Approva & Pubblica',
      rejectCta: 'Rifiuta',
      flagCta: 'Segnala',
      actionSuccessNotice: 'Decisione di moderazione registrata.',
      historyTitle: 'Cronologia decisioni',
      historyEmpty: 'Nessuna decisione precedente.',
      kinds: {
        small_ad: 'Piccolo annuncio',
        memorial: 'Commemorazione',
        lost_found: 'Oggetti smarriti',
      },
      statuses: {
        draft: 'Bozza',
        pending_review: 'In attesa',
        published: 'Pubblicato',
        rejected: 'Rifiutato',
        flagged: 'Segnalato',
        archived: 'Archiviato',
      },
    },
    reports: {
      title: 'Segnalazioni di abuso',
      subtitle: 'Analizza e risolvi le segnalazioni inviate dagli utenti.',
      filterStatusLabel: 'Stato',
      filterReasonLabel: 'Motivo',
      allFilter: 'Tutti',
      refreshCta: 'Aggiorna',
      loading: 'Caricamento segnalazioni…',
      empty: 'Nessuna segnalazione per i filtri selezionati.',
      targetLabel: 'Oggetto',
      reporterLabel: 'Segnalato da',
      anonymousReporter: 'Anonimo',
      resolutionNoteLabel: 'Nota di risoluzione (audit)',
      resolutionNotePlaceholder: 'Documenta l’esito della revisione…',
      flagTargetCheckbox: 'Segnala anche l’annuncio interessato',
      markUnderReviewCta: 'Prendi in carico',
      resolveCta: 'Risolvi (azione applicata)',
      dismissCta: 'Archivia segnalazione',
      updatedNotice: 'Segnalazione aggiornata.',
      statuses: {
        open: 'Aperta',
        under_review: 'In esame',
        resolved_action_taken: 'Risolta',
        dismissed: 'Respinta',
      },
      reasons: {
        spam: 'Spam',
        harassment: 'Molestie',
        misinformation: 'Disinformazione',
        inappropriate: 'Inappropriato',
        privacy_violation: 'Violazione privacy',
        scam: 'Truffa',
        other: 'Altro',
      },
    },
    claims: {
      title: 'Richieste di rivendicazione',
      subtitle: 'Verifica la proprietà prima di approvare o respingere.',
      filterStatusLabel: 'Stato',
      allFilter: 'Tutti',
      refreshCta: 'Aggiorna',
      loading: 'Caricamento richieste…',
      empty: 'Nessuna richiesta per i filtri selezionati.',
      listingIdLabel: 'Scheda #',
      claimantLabel: 'Richiedente ID #',
      evidenceLabel: 'Prove / nota',
      promotionNotice:
        'Nota: L’approvazione assegna la proprietà della scheda e promuove automaticamente l’utente da «member» a «business_owner».',
      reviewNoteLabel: 'Nota di revisione',
      reviewNotePlaceholder: 'Motivo di approvazione o rifiuto (obbligatorio per il rifiuto)…',
      rejectReasonRequiredError: 'Inserisci un motivo chiaro per respingere la richiesta.',
      approveCta: 'Approva',
      rejectCta: 'Rifiuta',
      reviewedNotice: 'Richiesta elaborata.',
      statuses: {
        pending: 'In attesa',
        approved: 'Approvata',
        rejected: 'Respinta',
        withdrawn: 'Ritirata',
      },
    },
  },
  admin: {
    subNavAriaLabel: 'Sezioni amministrazione',
    usersTab: 'Utenti & Ruoli',
    conditionsTab: 'Condizioni Live (Override)',
    auditTab: 'Registro Audit',
    genericError: 'Operazione amministrativa non riuscita.',
    requestIdLabel: 'ID richiesta',
    users: {
      title: 'Utenti, Ruoli & Inviti',
      subtitle: 'Gestisci account, assegna ruoli e invia inviti sicuri.',
      searchPlaceholder: 'Cerca per nome o email…',
      filterRoleLabel: 'Ruolo',
      filterStatusLabel: 'Stato',
      allFilter: 'Tutti',
      inviteCta: '+ Invita utente',
      loading: 'Caricamento utenti…',
      empty: 'Nessun utente trovato.',
      selfBadge: 'Il tuo account',
      changeRoleCta: 'Cambia ruolo',
      suspendCta: 'Sospendi',
      activateCta: 'Riattiva',
      selfSuspendDisabledHint: 'Non puoi sospendere il tuo stesso account amministratore.',
      roleModalTitle: 'Modifica ruolo utente',
      roleRevocationWarning:
        'Attenzione: La modifica del ruolo revoca immediatamente tutte le sessioni attive dell’utente.',
      roleSelectLabel: 'Nuovo ruolo',
      reasonLabel: 'Motivo (audit)',
      reasonPlaceholder: 'Es: Promozione a moderatore…',
      confirmCta: 'Conferma',
      cancelCta: 'Annulla',
      inviteModalTitle: 'Invita utente / amministratore',
      inviteEmailLabel: 'Email',
      inviteDisplayNameLabel: 'Nome visualizzato',
      inviteRoleLabel: 'Ruolo assegnato',
      inviteSubmitCta: 'Invia invito',
      inviteSuccessNotice: 'Invito creato e inviato con successo.',
      roleUpdatedNotice: 'Ruolo aggiornato e sessioni revocate.',
      statusUpdatedNotice: 'Stato account aggiornato.',
      previousPageCta: 'Precedente',
      nextPageCta: 'Successiva',
      pageLabel: 'Pagina',
      roles: {
        member: 'Membro',
        contributor: 'Contributore',
        business_owner: 'Titolare attività',
        moderator: 'Moderatore',
        admin: 'Amministratore',
      },
      statuses: {
        active: 'Attivo',
        pending_verification: 'In attesa di verifica',
        suspended: 'Sospeso',
      },
    },
    conditions: {
      title: 'Override manuale — Condizioni Live',
      subtitle: 'Sovrascrivi temporaneamente Meteo, Neve o Passo Prislop (DN18).',
      refreshUpstreamCta: 'Aggiorna da fonti esterne',
      refreshingLabel: 'Aggiornamento…',
      loading: 'Caricamento condizioni…',
      manualOverrideBadge: 'Override manuale attivo',
      staleBadge: 'Dati obsoleti',
      liveBadge: 'Automatico live',
      expiresAtLabel: 'Scade il (Europe/Bucharest)',
      overrideReasonLabel: 'Motivo override (audit)',
      overrideReasonPlaceholder: 'Es: Allerta Salvamont — bufera su DN18',
      severityLabel: 'Severità',
      summaryRoLabel: 'Riepilogo RO',
      summaryEnLabel: 'Riepilogo EN (opzionale)',
      summaryItLabel: 'Riepilogo IT (opzionale)',
      ttlMinutesLabel: 'Durata override (minuti)',
      advisoryNoteLabel: 'Nota avviso (opzionale)',
      temperatureLabel: 'Temperatura (°C)',
      snowDepthLabel: 'Altezza neve (cm)',
      roadOpenLabel: 'Strada aperta (DN18)',
      chainsRequiredLabel: 'Catene obbligatorie',
      setOverrideCta: 'Applica override',
      clearOverrideCta: 'Rimuovi override',
      overrideSetNotice: 'Override manuale attivato.',
      overrideClearedNotice: 'Override manuale rimosso e dati aggiornati.',
      upstreamRefreshedNotice: 'Condizioni aggiornate dalle fonti esterne.',
      kinds: {
        weather: 'Meteo Borșa',
        snow: 'Neve & Piste',
        road_prislop: 'Passo Prislop (DN18)',
      },
      severities: {
        normal: 'Normale',
        advisory: 'Informativa',
        warning: 'Avviso',
        critical: 'Critico',
      },
    },
    audit: {
      title: 'Registro Audit (Immutabile)',
      subtitle: 'Tracciamento di sicurezza, moderazione, proprietà e permessi.',
      actionPlaceholder: 'Filtra per azione (es: user.role_changed)',
      targetTypePlaceholder: 'Tipo oggetto (es: user, community_post)',
      filterCta: 'Filtra',
      loading: 'Caricamento registro audit…',
      empty: 'Nessuna voce trovata per i filtri selezionati.',
      occurredAtLabel: 'Data (Europe/Bucharest)',
      actorLabel: 'Attore',
      actionLabel: 'Azione',
      targetLabel: 'Oggetto',
      correlationLabel: 'Request ID',
      previousPageCta: 'Precedente',
      nextPageCta: 'Successiva',
      pageLabel: 'Pagina',
    },
  },
  billing: {
    title: 'Abbonamenti & Fatturazione',
    subtitle: 'Piani disponibili per promuovere le attività locali e sostenere Borșa.ro.',
    stubBannerTitle: 'Modalità anteprima (Stub)',
    stubBannerBody:
      'I gateway di pagamento (Stripe / Netopia / EuPlătesc) sono in modalità dimostrativa. Il checkout live sarà attivato in una fase successiva.',
    unavailableTitle: 'Fatturazione disattivata sul server',
    unavailableBody:
      'Il modulo di fatturazione è disattivato nella configurazione API (BILLING_ENABLED=false).',
    plansSectionTitle: 'Piani disponibili',
    emptyPlans: 'Nessun piano attivo configurato.',
    subscriptionsSectionTitle: 'I tuoi abbonamenti',
    emptySubscriptions: 'Nessun abbonamento attivo al momento.',
    vatIncludedLabel: 'IVA',
    stubCheckoutDisabledCta: 'Checkout non disponibile in modalità stub',
    periodEndLabel: 'Valido fino al',
    providerLabel: 'Provider',
    targets: {
      business_featured: 'Attività in evidenza',
      small_ad_pack: 'Pacchetto Annunci',
      supporter: 'Sostenitore Borșa.ro',
    },
    intervals: {
      month: '/ mese',
      year: '/ anno',
      one_time: 'una tantum',
    },
    subscriptionStatuses: {
      pending: 'In attesa',
      active: 'Attivo',
      past_due: 'Scaduto (pagamento)',
      canceled: 'Annullato',
      expired: 'Scaduto',
    },
    genericError: 'Impossibile caricare i dati di fatturazione.',
    requestIdLabel: 'ID richiesta',
  },
};

const DASHBOARD_DICTIONARIES: Record<ContentLocale, DashboardDictionary> = {
  ro: RO_DASHBOARD_DICTIONARY,
  en: EN_DASHBOARD_DICTIONARY,
  it: IT_DASHBOARD_DICTIONARY,
};

export function getDashboardDictionary(locale: ContentLocale): DashboardDictionary {
  return DASHBOARD_DICTIONARIES[locale];
}
