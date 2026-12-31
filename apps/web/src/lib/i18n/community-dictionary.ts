import type { AbuseReportReason, CommunityPostKind, CommunityPostStatus } from '@borsa/shared';
import type { ContentLocale } from './config';
import { resolveLocale } from './config';

export interface CommunityDictionary {
  readonly seo: {
    readonly indexTitle: string;
    readonly indexDescription: string;
    readonly detailDescriptionFallback: string;
    readonly composerTitle: string;
    readonly composerDescription: string;
    readonly myPostsTitle: string;
    readonly myPostsDescription: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly newPostCta: string;
    readonly myPostsCta: string;
  };
  readonly tabs: {
    readonly all: string;
    readonly filterAriaLabel: string;
  };
  readonly kinds: Readonly<Record<CommunityPostKind, string>>;
  readonly kindDescriptions: Readonly<Record<CommunityPostKind, string>>;
  readonly statuses: Readonly<Record<CommunityPostStatus, string>>;
  readonly card: {
    readonly readMore: string;
    readonly memorialVerified: string;
    readonly hasContactBadge: string;
    readonly publishedLabel: string;
    readonly priceLabel: string;
  };
  readonly empty: {
    readonly title: string;
    readonly description: string;
    readonly actionLabel: string;
  };
  readonly pagination: {
    readonly previous: string;
    readonly next: string;
    readonly pageOf: string;
  };
  readonly detail: {
    readonly backToBoard: string;
    readonly publishedAt: string;
    readonly locationLabel: string;
    readonly priceLabel: string;
    readonly memorialDignityNote: string;
    readonly memorialVerifiedBadge: string;
    readonly contactPrivacyNote: string;
    readonly reportAbuseButton: string;
    readonly unavailableTitle: string;
    readonly unavailableDetail: string;
  };
  readonly abuseReport: {
    readonly triggerLabel: string;
    readonly title: string;
    readonly subtitle: string;
    readonly reasonLabel: string;
    readonly detailsLabel: string;
    readonly detailsPlaceholder: string;
    readonly detailsHint: string;
    readonly submitButton: string;
    readonly submittingButton: string;
    readonly cancelButton: string;
    readonly closeAriaLabel: string;
    readonly successTitle: string;
    readonly successDetail: string;
    readonly signInPrompt: string;
    readonly signInCta: string;
    readonly validationError: string;
    readonly reasons: Readonly<Record<AbuseReportReason, string>>;
  };
  readonly composer: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly kindLabel: string;
    readonly titleLabel: string;
    readonly titlePlaceholder: string;
    readonly bodyLabel: string;
    readonly bodyPlaceholder: string;
    readonly priceLabel: string;
    readonly pricePlaceholder: string;
    readonly locationLabel: string;
    readonly locationPlaceholder: string;
    readonly contactSectionTitle: string;
    readonly contactSectionHint: string;
    readonly contactNameLabel: string;
    readonly contactPhoneLabel: string;
    readonly contactEmailLabel: string;
    readonly quotaTitle: string;
    readonly quotaSummary: string;
    readonly quotaReachedHint: string;
    readonly memorialSectionTitle: string;
    readonly memorialPrivacyReassurance: string;
    readonly familyContactNameLabel: string;
    readonly familyRelationshipLabel: string;
    readonly familyRelationshipPlaceholder: string;
    readonly familyContactPhoneLabel: string;
    readonly familyNotesLabel: string;
    readonly consentConfirmedLabel: string;
    readonly moderationNotice: string;
    readonly saveDraftButton: string;
    readonly submitReviewButton: string;
    readonly submittingButton: string;
    readonly createdDraftSuccess: string;
    readonly createdPendingSuccess: string;
    readonly viewMyPostsCta: string;
    readonly backToBoardCta: string;
    readonly validationSummary: string;
  };
  readonly myPosts: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly newPostCta: string;
    readonly backToAccountCta: string;
    readonly filterAllStatuses: string;
    readonly emptyTitle: string;
    readonly emptyDescription: string;
    readonly loadingLabel: string;
    readonly submittedAtLabel: string;
    readonly publishedAtLabel: string;
    readonly createdAtLabel: string;
    readonly viewPublicLink: string;
    readonly editButton: string;
    readonly saveEditButton: string;
    readonly cancelEditButton: string;
    readonly submitForReviewButton: string;
    readonly archiveButton: string;
    readonly deleteButton: string;
    readonly deleteConfirm: string;
    readonly actionInProgress: string;
    readonly statusUpdatedMessage: string;
    readonly postDeletedMessage: string;
    readonly postEditedMessage: string;
    readonly rejectedHint: string;
    readonly pendingHint: string;
    readonly flaggedHint: string;
    readonly memorialConsentRecorded: string;
  };
}

const roCommunity: CommunityDictionary = {
  seo: {
    indexTitle: 'Comunitate Borșa — Mică publicitate, anunțuri comemorative & pierdut/găsit',
    indexDescription:
      'Anunțuri locale din Borșa, Maramureș: mică publicitate, anunțuri comemorative verificate și obiecte pierdute sau găsite.',
    detailDescriptionFallback: 'Anunț publicat în comunitatea Borșa.ro.',
    composerTitle: 'Adaugă anunț în comunitate',
    composerDescription:
      'Publică un anunț de mică publicitate, un anunț comemorativ sau un mesaj pierdut/găsit în Borșa.',
    myPostsTitle: 'Postările mele — Comunitate Borșa.ro',
    myPostsDescription: 'Gestionează ciornele, trimiterile spre moderare și anunțurile publicate.',
  },
  hero: {
    eyebrow: 'Comunitate locală · Borșa',
    title: 'Anunțuri ale comunității din Borșa',
    subtitle:
      'Mică publicitate între localnici, anunțuri comemorative cu respect și obiecte pierdute sau găsite.',
    newPostCta: 'Adaugă anunț',
    myPostsCta: 'Postările mele',
  },
  tabs: {
    all: 'Toate',
    filterAriaLabel: 'Filtrează anunțurile după tip',
  },
  kinds: {
    small_ad: 'Mică Publicitate',
    memorial: 'Anunțuri Comemorative',
    lost_found: 'Pierdut & Găsit',
  },
  kindDescriptions: {
    small_ad: 'Vânzări, închirieri și servicii locale (limită lunară gratuită pentru membri).',
    memorial: 'Anunțuri de deces și comemorări verificate cu acordul familiei.',
    lost_found: 'Obiecte, documente sau animale pierdute ori găsite în zona Borșa.',
  },
  statuses: {
    draft: 'Ciornă',
    pending_review: 'În moderare',
    published: 'Publicat',
    rejected: 'Respins',
    flagged: 'Semnalat',
    archived: 'Arhivat',
  },
  card: {
    readMore: 'Citește anunțul',
    memorialVerified: 'Anunț verificat de familie',
    hasContactBadge: 'Date de contact disponibile la moderare',
    publishedLabel: 'Publicat',
    priceLabel: 'Preț',
  },
  empty: {
    title: 'Nu există încă anunțuri publicate în această categorie',
    description:
      'Fii primul care publică un anunț util pentru comunitatea din Borșa sau alege o altă categorie.',
    actionLabel: 'Publică un anunț',
  },
  pagination: {
    previous: 'Pagina anterioară',
    next: 'Pagina următoare',
    pageOf: 'Pagina {page} din {total}',
  },
  detail: {
    backToBoard: 'Înapoi la comunitate',
    publishedAt: 'Publicat la',
    locationLabel: 'Zonă / Locație',
    priceLabel: 'Preț estimativ',
    memorialDignityNote:
      'Acest anunț comemorativ a fost verificat în prealabil de echipa de moderare. Datele de contact ale familiei nu sunt publicate.',
    memorialVerifiedBadge: 'Anunț verificat de familie',
    contactPrivacyNote:
      'Pentru protecția datelor personale, telefonul și emailul autorului nu sunt afișate public.',
    reportAbuseButton: 'Raportează anunțul',
    unavailableTitle: 'Anunțul nu a putut fi încărcat',
    unavailableDetail: 'Serviciul comunității este temporar indisponibil. Încearcă din nou.',
  },
  abuseReport: {
    triggerLabel: 'Raportează conținut',
    title: 'Raportează acest anunț',
    subtitle:
      'Ajută-ne să păstrăm comunitatea Borșa sigură și respectuoasă. Raportările sunt analizate de moderatori.',
    reasonLabel: 'Motivul raportării',
    detailsLabel: 'Detalii suplimentare (opțional)',
    detailsPlaceholder: 'Descrie pe scurt problema observată (minim 5 caractere)...',
    detailsHint: 'Nu include date personale sensibile în raportare.',
    submitButton: 'Trimite raportarea',
    submittingButton: 'Se trimite...',
    cancelButton: 'Anulează',
    closeAriaLabel: 'Închide fereastra de raportare',
    successTitle: 'Raportarea a fost înregistrată',
    successDetail: 'Îți mulțumim. Echipa de moderare va verifica acest anunț cât mai curând.',
    signInPrompt: 'Autentifică-te pentru a asocia raportarea cu contul tău:',
    signInCta: 'Autentificare',
    validationError: 'Selectează un motiv valid (și minim 5 caractere dacă adaugi detalii).',
    reasons: {
      spam: 'Spam sau reclamă nesolicitată',
      harassment: 'Hărțuire sau limbaj abuziv',
      misinformation: 'Informații false sau înșelătoare',
      inappropriate: 'Conținut nepotrivit',
      privacy_violation: 'Încălcare a vieții private / date personale',
      scam: 'Suspiciune de fraudă sau înșelătorie',
      other: 'Alt motiv',
    },
  },
  composer: {
    eyebrow: 'Comunitate Borșa',
    title: 'Publică un anunț nou',
    subtitle:
      'Alege categoria potrivită. Anunțurile trimise spre publicare intră în coada de moderare înainte de afișarea publică.',
    kindLabel: 'Tipul anunțului',
    titleLabel: 'Titlu',
    titlePlaceholder: 'Ex.: Vând lemne de foc uscate, livrare în Borșa',
    bodyLabel: 'Descriere completă',
    bodyPlaceholder: 'Oferă detalii clare, fără a include date sensibile inutile...',
    priceLabel: 'Preț în RON (opțional)',
    pricePlaceholder: 'Ex.: 450',
    locationLabel: 'Zonă / Cartier în Borșa (opțional)',
    locationPlaceholder: 'Ex.: Centru, Complex Turistic, Băile Borșa',
    contactSectionTitle: 'Date de contact pentru moderare (opțional)',
    contactSectionHint: 'Aceste date sunt stocate privat și NU sunt publicate pe paginile publice.',
    contactNameLabel: 'Nume de contact',
    contactPhoneLabel: 'Telefon',
    contactEmailLabel: 'Email',
    quotaTitle: 'Limită lunară gratuită — Mică Publicitate',
    quotaSummary: '{used} / {limit} anunțuri gratuite utilizate în luna curentă (ora României).',
    quotaReachedHint:
      'Ai atins limita lunară gratuită pentru anunțuri de mică publicitate. Poți crea în continuare anunțuri comemorative sau pierdut/găsit.',
    memorialSectionTitle: 'Verificare și acord al familiei (obligatoriu)',
    memorialPrivacyReassurance:
      'Datele de contact ale familiei sunt vizibile EXCLUSIV moderatorilor Borșa.ro pentru verificare și nu sunt publicate niciodată pe site.',
    familyContactNameLabel: 'Nume persoană de contact din familie',
    familyRelationshipLabel: 'Grad de rudenie',
    familyRelationshipPlaceholder: 'Ex.: Fiică, Fiu, Soție, Frate',
    familyContactPhoneLabel: 'Telefon de verificare (opțional)',
    familyNotesLabel: 'Note pentru moderatori (opțional)',
    consentConfirmedLabel:
      'Confirm că am acordul explicit al familiei pentru publicarea acestui anunț comemorativ.',
    moderationNotice:
      'Toate anunțurile trimise spre publicare sunt verificate de un moderator înainte de a deveni vizibile public.',
    saveDraftButton: 'Salvează ca ciornă',
    submitReviewButton: 'Trimite spre moderare',
    submittingButton: 'Se salvează...',
    createdDraftSuccess: 'Anunțul a fost salvat ca ciornă în „Postările mele”.',
    createdPendingSuccess:
      'Anunțul a fost trimis spre moderare. Vei putea urmări statusul în „Postările mele”.',
    viewMyPostsCta: 'Vezi postările mele',
    backToBoardCta: 'Înapoi la comunitate',
    validationSummary: 'Verifică câmpurile marcate înainte de a continua.',
  },
  myPosts: {
    eyebrow: 'Contul meu · Comunitate',
    title: 'Postările mele',
    subtitle: 'Urmărește statusul de moderare, editează ciornele sau arhivează anunțurile tale.',
    newPostCta: 'Adaugă anunț nou',
    backToAccountCta: 'Înapoi la cont',
    filterAllStatuses: 'Toate statusurile',
    emptyTitle: 'Nu ai încă anunțuri în comunitate',
    emptyDescription:
      'Creează primul tău anunț de mică publicitate, comemorativ sau pierdut/găsit.',
    loadingLabel: 'Se încarcă postările tale...',
    submittedAtLabel: 'Trimis spre moderare',
    publishedAtLabel: 'Publicat',
    createdAtLabel: 'Creat',
    viewPublicLink: 'Vezi pagina publică',
    editButton: 'Editează',
    saveEditButton: 'Salvează modificările',
    cancelEditButton: 'Renunță',
    submitForReviewButton: 'Trimite spre moderare',
    archiveButton: 'Arhivează',
    deleteButton: 'Șterge',
    deleteConfirm: 'Ești sigur că vrei să ștergi acest anunț?',
    actionInProgress: 'Se procesează...',
    statusUpdatedMessage: 'Statusul anunțului a fost actualizat.',
    postDeletedMessage: 'Anunțul a fost șters.',
    postEditedMessage: 'Modificările au fost salvate.',
    rejectedHint: 'Anunțul a fost respins. Îl poți edita și retrimite spre moderare.',
    pendingHint: 'Anunțul așteaptă verificarea unui moderator.',
    flaggedHint: 'Anunțul a fost semnalat și este în curs de reverificare.',
    memorialConsentRecorded: 'Acordul familiei a fost înregistrat pentru moderare.',
  },
};

const enCommunity: CommunityDictionary = {
  seo: {
    indexTitle: 'Borșa Community — Classifieds, Memorial Notices & Lost & Found',
    indexDescription:
      'Local announcements from Borșa, Maramureș: classifieds, family-verified memorial notices, and lost & found.',
    detailDescriptionFallback: 'Published community announcement on Borșa.ro.',
    composerTitle: 'Create Community Post',
    composerDescription: 'Publish a classified ad, memorial notice, or lost & found post in Borșa.',
    myPostsTitle: 'My Posts — Borșa.ro Community',
    myPostsDescription:
      'Manage your drafts, moderation submissions, and published community posts.',
  },
  hero: {
    eyebrow: 'Local Community · Borșa',
    title: 'Borșa Community Board',
    subtitle:
      'Local classifieds, respectful family-verified memorial notices, and lost & found updates.',
    newPostCta: 'Add post',
    myPostsCta: 'My posts',
  },
  tabs: {
    all: 'All',
    filterAriaLabel: 'Filter community posts by type',
  },
  kinds: {
    small_ad: 'Classifieds',
    memorial: 'Memorial Notices',
    lost_found: 'Lost & Found',
  },
  kindDescriptions: {
    small_ad: 'Local sales, rentals, and services (monthly free member quota applies).',
    memorial: 'Obituary and memorial announcements verified with family consent.',
    lost_found: 'Lost or found belongings, documents, or pets in the Borșa area.',
  },
  statuses: {
    draft: 'Draft',
    pending_review: 'Pending Review',
    published: 'Published',
    rejected: 'Rejected',
    flagged: 'Flagged',
    archived: 'Archived',
  },
  card: {
    readMore: 'Read post',
    memorialVerified: 'Family-verified notice',
    hasContactBadge: 'Contact details kept private for moderation',
    publishedLabel: 'Published',
    priceLabel: 'Price',
  },
  empty: {
    title: 'No published posts in this category yet',
    description: 'Be the first to share a helpful announcement with the Borșa community.',
    actionLabel: 'Create a post',
  },
  pagination: {
    previous: 'Previous page',
    next: 'Next page',
    pageOf: 'Page {page} of {total}',
  },
  detail: {
    backToBoard: 'Back to community',
    publishedAt: 'Published on',
    locationLabel: 'Area / Location',
    priceLabel: 'Price',
    memorialDignityNote:
      'This memorial notice was reviewed by our moderation team. Family contact details are never published.',
    memorialVerifiedBadge: 'Family-verified notice',
    contactPrivacyNote:
      'For privacy protection, author phone numbers and email addresses are never shown publicly.',
    reportAbuseButton: 'Report post',
    unavailableTitle: 'Post could not be loaded',
    unavailableDetail: 'The community service is temporarily unavailable. Please try again.',
  },
  abuseReport: {
    triggerLabel: 'Report content',
    title: 'Report this post',
    subtitle:
      'Help keep the Borșa community safe and respectful. Reports are reviewed by moderators.',
    reasonLabel: 'Reason for reporting',
    detailsLabel: 'Additional details (optional)',
    detailsPlaceholder: 'Briefly describe the issue (at least 5 characters)...',
    detailsHint: 'Do not include sensitive personal information.',
    submitButton: 'Submit report',
    submittingButton: 'Submitting...',
    cancelButton: 'Cancel',
    closeAriaLabel: 'Close report dialog',
    successTitle: 'Report submitted',
    successDetail: 'Thank you. Our moderation team will review this post shortly.',
    signInPrompt: 'Sign in to associate this report with your account:',
    signInCta: 'Sign in',
    validationError: 'Please select a valid reason (and at least 5 characters if adding details).',
    reasons: {
      spam: 'Spam or unsolicited promotion',
      harassment: 'Harassment or abusive language',
      misinformation: 'False or misleading information',
      inappropriate: 'Inappropriate content',
      privacy_violation: 'Privacy violation / personal data',
      scam: 'Suspected scam or fraud',
      other: 'Other reason',
    },
  },
  composer: {
    eyebrow: 'Borșa Community',
    title: 'Create a new post',
    subtitle:
      'Choose a category. Posts submitted for review enter the moderation queue before appearing publicly.',
    kindLabel: 'Post type',
    titleLabel: 'Title',
    titlePlaceholder: 'e.g. Seasoned firewood available with delivery in Borșa',
    bodyLabel: 'Full description',
    bodyPlaceholder: 'Provide clear details without unnecessary sensitive data...',
    priceLabel: 'Price in RON (optional)',
    pricePlaceholder: 'e.g. 450',
    locationLabel: 'Area / Neighborhood in Borșa (optional)',
    locationPlaceholder: 'e.g. Center, Ski Resort, Băile Borșa',
    contactSectionTitle: 'Private contact details for moderation (optional)',
    contactSectionHint: 'Stored privately and NEVER displayed on public pages.',
    contactNameLabel: 'Contact name',
    contactPhoneLabel: 'Phone',
    contactEmailLabel: 'Email',
    quotaTitle: 'Monthly free quota — Classifieds',
    quotaSummary: '{used} / {limit} free classified ads used this calendar month (Bucharest time).',
    quotaReachedHint:
      'You have reached the monthly free classifieds limit. You can still post memorials or lost & found items.',
    memorialSectionTitle: 'Family verification & consent (required)',
    memorialPrivacyReassurance:
      'Family-consent contact details are visible ONLY to Borșa.ro moderators for verification and are never published publicly.',
    familyContactNameLabel: 'Family contact name',
    familyRelationshipLabel: 'Relationship',
    familyRelationshipPlaceholder: 'e.g. Daughter, Son, Spouse, Sibling',
    familyContactPhoneLabel: 'Verification phone (optional)',
    familyNotesLabel: 'Notes for moderators (optional)',
    consentConfirmedLabel:
      'I confirm that I have explicit family consent to publish this memorial notice.',
    moderationNotice:
      'All submitted posts are reviewed by a moderator before becoming publicly visible.',
    saveDraftButton: 'Save as draft',
    submitReviewButton: 'Submit for review',
    submittingButton: 'Saving...',
    createdDraftSuccess: 'Post saved as draft in "My Posts".',
    createdPendingSuccess: 'Post submitted for moderation review. Track its status in "My Posts".',
    viewMyPostsCta: 'View my posts',
    backToBoardCta: 'Back to community',
    validationSummary: 'Please check the highlighted fields before continuing.',
  },
  myPosts: {
    eyebrow: 'My Account · Community',
    title: 'My Posts',
    subtitle: 'Track moderation status, edit drafts, or archive your community posts.',
    newPostCta: 'Add new post',
    backToAccountCta: 'Back to account',
    filterAllStatuses: 'All statuses',
    emptyTitle: 'You have no community posts yet',
    emptyDescription: 'Create your first classified ad, memorial notice, or lost & found post.',
    loadingLabel: 'Loading your posts...',
    submittedAtLabel: 'Submitted for review',
    publishedAtLabel: 'Published',
    createdAtLabel: 'Created',
    viewPublicLink: 'View public page',
    editButton: 'Edit',
    saveEditButton: 'Save changes',
    cancelEditButton: 'Cancel',
    submitForReviewButton: 'Submit for review',
    archiveButton: 'Archive',
    deleteButton: 'Delete',
    deleteConfirm: 'Are you sure you want to delete this post?',
    actionInProgress: 'Working...',
    statusUpdatedMessage: 'Post status updated.',
    postDeletedMessage: 'Post deleted.',
    postEditedMessage: 'Changes saved.',
    rejectedHint: 'This post was rejected. You can edit and resubmit it for review.',
    pendingHint: 'This post is awaiting moderator review.',
    flaggedHint: 'This post was flagged and is under review.',
    memorialConsentRecorded: 'Family consent recorded for moderation.',
  },
};

const itCommunity: CommunityDictionary = {
  seo: {
    indexTitle: 'Comunità Borșa — Annunci locali, necrologi e oggetti smarriti',
    indexDescription:
      'Annunci locali da Borșa, Maramureș: piccola pubblicità, annunci commemorativi verificati e oggetti smarriti o ritrovati.',
    detailDescriptionFallback: 'Annuncio pubblicato nella comunità Borșa.ro.',
    composerTitle: 'Pubblica annuncio nella comunità',
    composerDescription: 'Crea un annuncio locale, commemorativo o smarrito/ritrovato a Borșa.',
    myPostsTitle: 'I miei annunci — Comunità Borșa.ro',
    myPostsDescription: 'Gestisci bozze, invii in moderazione e annunci pubblicati.',
  },
  hero: {
    eyebrow: 'Comunità locale · Borșa',
    title: 'Bacheca della comunità di Borșa',
    subtitle:
      'Piccola pubblicità locale, annunci commemorativi verificati con la famiglia e oggetti smarriti o ritrovati.',
    newPostCta: 'Aggiungi annuncio',
    myPostsCta: 'I miei annunci',
  },
  tabs: {
    all: 'Tutti',
    filterAriaLabel: 'Filtra gli annunci per categoria',
  },
  kinds: {
    small_ad: 'Piccola Pubblicità',
    memorial: 'Annunci Commemorativi',
    lost_found: 'Smarriti & Ritrovati',
  },
  kindDescriptions: {
    small_ad: 'Vendite, affitti e servizi locali (quota mensile gratuita per i membri).',
    memorial: 'Necrologi e commemorazioni verificati con il consenso della famiglia.',
    lost_found: 'Oggetti, documenti o animali smarriti o ritrovati nella zona di Borșa.',
  },
  statuses: {
    draft: 'Bozza',
    pending_review: 'In moderazione',
    published: 'Pubblicato',
    rejected: 'Respinto',
    flagged: 'Segnalato',
    archived: 'Archiviato',
  },
  card: {
    readMore: 'Leggi annuncio',
    memorialVerified: 'Annuncio verificato dalla famiglia',
    hasContactBadge: 'Contatti privati per la moderazione',
    publishedLabel: 'Pubblicato',
    priceLabel: 'Prezzo',
  },
  empty: {
    title: 'Nessun annuncio pubblicato in questa categoria',
    description: 'Pubblica per primo un annuncio utile per la comunità di Borșa.',
    actionLabel: 'Pubblica un annuncio',
  },
  pagination: {
    previous: 'Pagina precedente',
    next: 'Pagina successiva',
    pageOf: 'Pagina {page} di {total}',
  },
  detail: {
    backToBoard: 'Torna alla comunità',
    publishedAt: 'Pubblicato il',
    locationLabel: 'Zona / Località',
    priceLabel: 'Prezzo',
    memorialDignityNote:
      'Questo annuncio commemorativo è stato verificato dai moderatori. I contatti della famiglia non vengono pubblicati.',
    memorialVerifiedBadge: 'Annuncio verificato dalla famiglia',
    contactPrivacyNote:
      'Per tutelare la privacy, telefono ed email dell’autore non sono visibili pubblicamente.',
    reportAbuseButton: 'Segnala annuncio',
    unavailableTitle: 'Impossibile caricare l’annuncio',
    unavailableDetail: 'Il servizio della comunità è temporaneamente non disponibile.',
  },
  abuseReport: {
    triggerLabel: 'Segnala contenuto',
    title: 'Segnala questo annuncio',
    subtitle: 'Aiutaci a mantenere la comunità di Borșa sicura e rispettosa.',
    reasonLabel: 'Motivo della segnalazione',
    detailsLabel: 'Dettagli aggiuntivi (opzionale)',
    detailsPlaceholder: 'Descrivi brevemente il problema (almeno 5 caratteri)...',
    detailsHint: 'Non inserire dati personali sensibili.',
    submitButton: 'Invia segnalazione',
    submittingButton: 'Invio in corso...',
    cancelButton: 'Annulla',
    closeAriaLabel: 'Chiudi finestra di segnalazione',
    successTitle: 'Segnalazione inviata',
    successDetail: 'Grazie. Il team di moderazione esaminerà questo annuncio al più presto.',
    signInPrompt: 'Accedi per associare la segnalazione al tuo account:',
    signInCta: 'Accedi',
    validationError: 'Seleziona un motivo valido (e almeno 5 caratteri se aggiungi dettagli).',
    reasons: {
      spam: 'Spam o promozione non richiesta',
      harassment: 'Molestie o linguaggio offensivo',
      misinformation: 'Informazioni false o fuorvianti',
      inappropriate: 'Contenuto inappropriato',
      privacy_violation: 'Violazione della privacy / dati personali',
      scam: 'Sospetta truffa o frode',
      other: 'Altro motivo',
    },
  },
  composer: {
    eyebrow: 'Comunità Borșa',
    title: 'Pubblica un nuovo annuncio',
    subtitle:
      'Scegli la categoria. Gli annunci inviati per la pubblicazione passano dalla moderazione.',
    kindLabel: 'Tipo di annuncio',
    titleLabel: 'Titolo',
    titlePlaceholder: 'Es.: Vendo legna da ardere stagionata con consegna a Borșa',
    bodyLabel: 'Descrizione completa',
    bodyPlaceholder: 'Fornisci dettagli chiari senza dati sensibili superflui...',
    priceLabel: 'Prezzo in RON (opzionale)',
    pricePlaceholder: 'Es.: 450',
    locationLabel: 'Zona / Quartiere a Borșa (opzionale)',
    locationPlaceholder: 'Es.: Centro, Complesso Turistico, Băile Borșa',
    contactSectionTitle: 'Contatti privati per la moderazione (opzionale)',
    contactSectionHint: 'Salvati privatamente e MAI mostrati sulle pagine pubbliche.',
    contactNameLabel: 'Nome di contatto',
    contactPhoneLabel: 'Telefono',
    contactEmailLabel: 'Email',
    quotaTitle: 'Quota mensile gratuita — Piccola Pubblicità',
    quotaSummary:
      '{used} / {limit} annunci gratuiti utilizzati nel mese corrente (ora di Bucarest).',
    quotaReachedHint:
      'Hai raggiunto il limite mensile gratuito per la piccola pubblicità. Puoi comunque pubblicare necrologi o oggetti smarriti.',
    memorialSectionTitle: 'Verifica e consenso della famiglia (obbligatorio)',
    memorialPrivacyReassurance:
      'I contatti della famiglia sono visibili ESCLUSIVAMENTE ai moderatori di Borșa.ro per verifica e non vengono mai pubblicati.',
    familyContactNameLabel: 'Nome contatto familiare',
    familyRelationshipLabel: 'Grado di parentela',
    familyRelationshipPlaceholder: 'Es.: Figlia, Figlio, Coniuge, Fratello',
    familyContactPhoneLabel: 'Telefono di verifica (opzionale)',
    familyNotesLabel: 'Note per i moderatori (opzionale)',
    consentConfirmedLabel:
      'Confermo di avere il consenso esplicito della famiglia per pubblicare questo annuncio commemorativo.',
    moderationNotice:
      'Tutti gli annunci inviati vengono verificati da un moderatore prima di diventare pubblici.',
    saveDraftButton: 'Salva come bozza',
    submitReviewButton: 'Invia in moderazione',
    submittingButton: 'Salvataggio...',
    createdDraftSuccess: 'Annuncio salvato come bozza in "I miei annunci".',
    createdPendingSuccess:
      'Annuncio inviato in moderazione. Controlla lo stato in "I miei annunci".',
    viewMyPostsCta: 'Vai ai miei annunci',
    backToBoardCta: 'Torna alla comunità',
    validationSummary: 'Controlla i campi evidenziati prima di continuare.',
  },
  myPosts: {
    eyebrow: 'Il mio account · Comunità',
    title: 'I miei annunci',
    subtitle: 'Controlla lo stato di moderazione, modifica le bozze o archivia i tuoi annunci.',
    newPostCta: 'Nuovo annuncio',
    backToAccountCta: 'Torna all’account',
    filterAllStatuses: 'Tutti gli stati',
    emptyTitle: 'Non hai ancora pubblicato annunci',
    emptyDescription: 'Crea il tuo primo annuncio locale, commemorativo o smarrito/ritrovato.',
    loadingLabel: 'Caricamento dei tuoi annunci...',
    submittedAtLabel: 'Inviato in moderazione',
    publishedAtLabel: 'Pubblicato',
    createdAtLabel: 'Creato',
    viewPublicLink: 'Vedi pagina pubblica',
    editButton: 'Modifica',
    saveEditButton: 'Salva modifiche',
    cancelEditButton: 'Annulla',
    submitForReviewButton: 'Invia in moderazione',
    archiveButton: 'Archivia',
    deleteButton: 'Elimina',
    deleteConfirm: 'Sei sicuro di voler eliminare questo annuncio?',
    actionInProgress: 'Elaborazione...',
    statusUpdatedMessage: 'Stato dell’annuncio aggiornato.',
    postDeletedMessage: 'Annuncio eliminato.',
    postEditedMessage: 'Modifiche salvate.',
    rejectedHint: 'L’annuncio è stato respinto. Puoi modificarlo e reinviarlo.',
    pendingHint: 'L’annuncio è in attesa di moderazione.',
    flaggedHint: 'L’annuncio è stato segnalato ed è in verifica.',
    memorialConsentRecorded: 'Consenso della famiglia registrato per la moderazione.',
  },
};

const COMMUNITY_DICTIONARIES: Record<ContentLocale, CommunityDictionary> = {
  ro: roCommunity,
  en: enCommunity,
  it: itCommunity,
};

export function getCommunityDictionary(locale: string | null | undefined): CommunityDictionary {
  return COMMUNITY_DICTIONARIES[resolveLocale(locale)];
}
