import type { NewsletterTopic } from '@borsa/shared';
import type { ContentLocale } from './config';
import { resolveLocale } from './config';

export interface NewsletterDictionary {
  readonly topics: Readonly<Record<NewsletterTopic, string>>;
  readonly topicDescriptions: Readonly<Record<NewsletterTopic, string>>;
  readonly signup: {
    readonly title: string;
    readonly subtitle: string;
    readonly emailLabel: string;
    readonly emailPlaceholder: string;
    readonly topicsLabel: string;
    readonly consentLabel: string;
    readonly submitButton: string;
    readonly submittingButton: string;
    readonly pendingTitle: string;
    readonly pendingDetail: string;
    readonly alreadyConfirmedTitle: string;
    readonly alreadyConfirmedDetail: string;
    readonly validationError: string;
  };
  readonly confirm: {
    readonly seoTitle: string;
    readonly seoDescription: string;
    readonly eyebrow: string;
    readonly title: string;
    readonly loadingMessage: string;
    readonly successTitle: string;
    readonly successDetail: string;
    readonly missingTokenTitle: string;
    readonly missingTokenDetail: string;
    readonly expiredOrInvalidTitle: string;
    readonly backHomeCta: string;
    readonly retryButton: string;
  };
  readonly preferences: {
    readonly seoTitle: string;
    readonly seoDescription: string;
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly localeLabel: string;
    readonly topicsLabel: string;
    readonly saveButton: string;
    readonly savingButton: string;
    readonly savedTitle: string;
    readonly savedDetail: string;
    readonly missingTokenTitle: string;
    readonly missingTokenDetail: string;
    readonly unsubscribeLinkLabel: string;
    readonly backHomeCta: string;
    readonly validationError: string;
  };
  readonly unsubscribe: {
    readonly seoTitle: string;
    readonly seoDescription: string;
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly loadingMessage: string;
    readonly confirmButton: string;
    readonly submittingButton: string;
    readonly successTitle: string;
    readonly successDetail: string;
    readonly alreadyUnsubscribedDetail: string;
    readonly missingTokenTitle: string;
    readonly missingTokenDetail: string;
    readonly preferencesCta: string;
    readonly resubscribeCta: string;
    readonly backHomeCta: string;
  };
}

const roNewsletter: NewsletterDictionary = {
  topics: {
    weekly_digest: 'Rezumat săptămânal Borșa',
    events_weekend: 'Evenimente de weekend',
    conditions_alerts: 'Alerte condiții & Pasul Prislop',
    local_deals: 'Recomandări și oferte locale',
  },
  topicDescriptions: {
    weekly_digest: 'Cele mai importante noutăți și ghiduri din Borșa, o dată pe săptămână.',
    events_weekend: 'Ce se întâmplă în Borșa în fiecare weekend.',
    conditions_alerts: 'Informări despre zăpadă, pârtii și circulația pe DN18 / Pasul Prislop.',
    local_deals: 'Selecții sezoniere de la gazde și producători locali.',
  },
  signup: {
    title: 'Newsletter Borșa.ro',
    subtitle: 'Primește condiții alpine, evenimente de weekend și ghiduri locale.',
    emailLabel: 'Adresă de email',
    emailPlaceholder: 'nume@exemplu.ro',
    topicsLabel: 'Subiecte preferate',
    consentLabel: 'Sunt de acord să primesc newsletter-ul Borșa.ro (mă pot dezabona oricând).',
    submitButton: 'Abonează-te',
    submittingButton: 'Se trimite...',
    pendingTitle: 'Verifică emailul pentru confirmare',
    pendingDetail:
      'Ți-am trimis un link de confirmare (double opt-in). Deschide emailul pentru a activa abonarea.',
    alreadyConfirmedTitle: 'Ești deja abonat',
    alreadyConfirmedDetail:
      'Această adresă de email este deja confirmată pentru newsletter-ul Borșa.ro.',
    validationError: 'Introdu o adresă de email validă și bifează acordul GDPR.',
  },
  confirm: {
    seoTitle: 'Confirmare newsletter — Borșa.ro',
    seoDescription: 'Confirmă abonarea la newsletter-ul Borșa.ro.',
    eyebrow: 'Newsletter · Double Opt-In',
    title: 'Confirmare abonare',
    loadingMessage: 'Se verifică linkul de confirmare...',
    successTitle: 'Abonare confirmată',
    successDetail: 'Îți mulțumim! Vei primi edițiile selectate ale newsletter-ului Borșa.ro.',
    missingTokenTitle: 'Link de confirmare incomplet',
    missingTokenDetail:
      'Tokenul de confirmare lipsește sau este invalid. Verifică linkul primit pe email.',
    expiredOrInvalidTitle: 'Linkul nu a putut fi confirmat',
    backHomeCta: 'Înapoi la Borșa.ro',
    retryButton: 'Încearcă din nou',
  },
  preferences: {
    seoTitle: 'Preferințe newsletter — Borșa.ro',
    seoDescription: 'Actualizează subiectele și limba newsletter-ului Borșa.ro.',
    eyebrow: 'Newsletter · Preferințe',
    title: 'Preferințele tale de newsletter',
    subtitle: 'Alege limba și temele pe care dorești să le primești din Borșa.',
    localeLabel: 'Limba preferată',
    topicsLabel: 'Subiecte active',
    saveButton: 'Salvează preferințele',
    savingButton: 'Se salvează...',
    savedTitle: 'Preferințele au fost actualizate',
    savedDetail: 'Setările tale au fost salvate cu succes.',
    missingTokenTitle: 'Link de gestionare incomplet',
    missingTokenDetail:
      'Folosește linkul personalizat din emailul Borșa.ro pentru a-ți modifica preferințele.',
    unsubscribeLinkLabel: 'Dezabonare completă',
    backHomeCta: 'Înapoi la Borșa.ro',
    validationError: 'Selectează cel puțin un subiect valid.',
  },
  unsubscribe: {
    seoTitle: 'Dezabonare newsletter — Borșa.ro',
    seoDescription: 'Dezabonare rapidă (RFC 8058) de la newsletter-ul Borșa.ro.',
    eyebrow: 'Newsletter · Dezabonare',
    title: 'Dezabonare newsletter',
    subtitle: 'Confirmă dezabonarea cu un singur click sau ajustează-ți preferințele.',
    loadingMessage: 'Se procesează dezabonarea...',
    confirmButton: 'Confirmă dezabonarea',
    submittingButton: 'Se procesează...',
    successTitle: 'Te-ai dezabonat cu succes',
    successDetail: 'Nu vei mai primi emailuri din newsletter-ul Borșa.ro.',
    alreadyUnsubscribedDetail: 'Această adresă era deja dezabonată de la newsletter-ul Borșa.ro.',
    missingTokenTitle: 'Link de dezabonare incomplet',
    missingTokenDetail:
      'Tokenul de dezabonare lipsește sau este invalid. Folosește linkul din emailul primit.',
    preferencesCta: 'Modifică preferințele',
    resubscribeCta: 'Reabonează-te din subsol',
    backHomeCta: 'Înapoi la Borșa.ro',
  },
};

const enNewsletter: NewsletterDictionary = {
  topics: {
    weekly_digest: 'Borșa Weekly Digest',
    events_weekend: 'Weekend Events',
    conditions_alerts: 'Conditions & Prislop Pass Alerts',
    local_deals: 'Local Picks & Offers',
  },
  topicDescriptions: {
    weekly_digest: 'Top highlights and mountain guides from Borșa once a week.',
    events_weekend: 'What is happening in Borșa each weekend.',
    conditions_alerts: 'Updates on snow, slopes, and DN18 / Prislop Pass road conditions.',
    local_deals: 'Seasonal highlights from local hosts and producers.',
  },
  signup: {
    title: 'Borșa.ro Newsletter',
    subtitle: 'Get alpine conditions, weekend events, and local guides in your inbox.',
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    topicsLabel: 'Preferred topics',
    consentLabel: 'I agree to receive the Borșa.ro newsletter (unsubscribe anytime).',
    submitButton: 'Subscribe',
    submittingButton: 'Sending...',
    pendingTitle: 'Check your email to confirm',
    pendingDetail:
      'We sent a double opt-in confirmation link. Open your email to activate your subscription.',
    alreadyConfirmedTitle: 'Already subscribed',
    alreadyConfirmedDetail: 'This email address is already confirmed for the Borșa.ro newsletter.',
    validationError: 'Please enter a valid email address and accept the GDPR consent checkbox.',
  },
  confirm: {
    seoTitle: 'Confirm Newsletter — Borșa.ro',
    seoDescription: 'Confirm your Borșa.ro newsletter subscription.',
    eyebrow: 'Newsletter · Double Opt-In',
    title: 'Confirm Subscription',
    loadingMessage: 'Verifying your confirmation link...',
    successTitle: 'Subscription confirmed',
    successDetail: 'Thank you! You will receive your selected Borșa.ro newsletter editions.',
    missingTokenTitle: 'Incomplete confirmation link',
    missingTokenDetail:
      'The confirmation token is missing or invalid. Please use the link from your email.',
    expiredOrInvalidTitle: 'Could not confirm subscription',
    backHomeCta: 'Back to Borșa.ro',
    retryButton: 'Try again',
  },
  preferences: {
    seoTitle: 'Newsletter Preferences — Borșa.ro',
    seoDescription: 'Update your Borșa.ro newsletter topics and language.',
    eyebrow: 'Newsletter · Preferences',
    title: 'Newsletter Preferences',
    subtitle: 'Choose your preferred language and topics from Borșa.',
    localeLabel: 'Preferred language',
    topicsLabel: 'Active topics',
    saveButton: 'Save preferences',
    savingButton: 'Saving...',
    savedTitle: 'Preferences updated',
    savedDetail: 'Your newsletter settings have been saved.',
    missingTokenTitle: 'Incomplete preferences link',
    missingTokenDetail:
      'Use the personalized link from your Borșa.ro email to manage your preferences.',
    unsubscribeLinkLabel: 'Unsubscribe completely',
    backHomeCta: 'Back to Borșa.ro',
    validationError: 'Please select valid topic preferences.',
  },
  unsubscribe: {
    seoTitle: 'Unsubscribe — Borșa.ro Newsletter',
    seoDescription: 'One-click RFC 8058 unsubscribe from the Borșa.ro newsletter.',
    eyebrow: 'Newsletter · Unsubscribe',
    title: 'Unsubscribe from Newsletter',
    subtitle: 'Confirm one-click unsubscribe or adjust your topics instead.',
    loadingMessage: 'Processing unsubscribe...',
    confirmButton: 'Confirm unsubscribe',
    submittingButton: 'Processing...',
    successTitle: 'You have been unsubscribed',
    successDetail: 'You will no longer receive Borșa.ro newsletter emails.',
    alreadyUnsubscribedDetail: 'This email address was already unsubscribed from Borșa.ro.',
    missingTokenTitle: 'Incomplete unsubscribe link',
    missingTokenDetail:
      'The unsubscribe token is missing or invalid. Please use the link from your email.',
    preferencesCta: 'Adjust preferences',
    resubscribeCta: 'Re-subscribe in footer',
    backHomeCta: 'Back to Borșa.ro',
  },
};

const itNewsletter: NewsletterDictionary = {
  topics: {
    weekly_digest: 'Riepilogo settimanale Borșa',
    events_weekend: 'Eventi del weekend',
    conditions_alerts: 'Allerte condizioni & Passo Prislop',
    local_deals: 'Consigli e offerte locali',
  },
  topicDescriptions: {
    weekly_digest: 'Le novità e le guide più utili da Borșa una volta a settimana.',
    events_weekend: 'Cosa succede a Borșa ogni fine settimana.',
    conditions_alerts: 'Aggiornamenti su neve, piste e viabilità sul Passo Prislop.',
    local_deals: 'Selezioni stagionali da strutture e produttori locali.',
  },
  signup: {
    title: 'Newsletter Borșa.ro',
    subtitle: 'Ricevi condizioni alpine, eventi del weekend e guide locali.',
    emailLabel: 'Indirizzo email',
    emailPlaceholder: 'nome@esempio.it',
    topicsLabel: 'Argomenti preferiti',
    consentLabel:
      'Accetto di ricevere la newsletter Borșa.ro (disiscrizione in qualsiasi momento).',
    submitButton: 'Iscriviti',
    submittingButton: 'Invio...',
    pendingTitle: 'Controlla la tua email per confermare',
    pendingDetail:
      'Ti abbiamo inviato un link di conferma (double opt-in). Apri l’email per attivare l’iscrizione.',
    alreadyConfirmedTitle: 'Già iscritto',
    alreadyConfirmedDetail: 'Questo indirizzo email è già confermato per la newsletter Borșa.ro.',
    validationError: 'Inserisci un indirizzo email valido e accetta il consenso GDPR.',
  },
  confirm: {
    seoTitle: 'Conferma newsletter — Borșa.ro',
    seoDescription: 'Conferma la tua iscrizione alla newsletter Borșa.ro.',
    eyebrow: 'Newsletter · Double Opt-In',
    title: 'Conferma iscrizione',
    loadingMessage: 'Verifica del link di conferma in corso...',
    successTitle: 'Iscrizione confermata',
    successDetail: 'Grazie! Riceverai le edizioni selezionate della newsletter Borșa.ro.',
    missingTokenTitle: 'Link di conferma incompleto',
    missingTokenDetail:
      'Il token di conferma è mancante o non valido. Usa il link ricevuto via email.',
    expiredOrInvalidTitle: 'Impossibile confermare l’iscrizione',
    backHomeCta: 'Torna a Borșa.ro',
    retryButton: 'Riprova',
  },
  preferences: {
    seoTitle: 'Preferenze newsletter — Borșa.ro',
    seoDescription: 'Aggiorna argomenti e lingua della newsletter Borșa.ro.',
    eyebrow: 'Newsletter · Preferenze',
    title: 'Preferenze newsletter',
    subtitle: 'Scegli lingua e argomenti che desideri ricevere da Borșa.',
    localeLabel: 'Lingua preferita',
    topicsLabel: 'Argomenti attivi',
    saveButton: 'Salva preferenze',
    savingButton: 'Salvataggio...',
    savedTitle: 'Preferenze aggiornate',
    savedDetail: 'Le tue impostazioni sono state salvate.',
    missingTokenTitle: 'Link preferenze incompleto',
    missingTokenDetail:
      'Usa il link personalizzato ricevuto nell’email Borșa.ro per gestire le preferenze.',
    unsubscribeLinkLabel: 'Disiscrizione completa',
    backHomeCta: 'Torna a Borșa.ro',
    validationError: 'Seleziona preferenze valide.',
  },
  unsubscribe: {
    seoTitle: 'Disiscrizione newsletter — Borșa.ro',
    seoDescription: 'Disiscrizione rapida (RFC 8058) dalla newsletter Borșa.ro.',
    eyebrow: 'Newsletter · Disiscrizione',
    title: 'Disiscrizione newsletter',
    subtitle: 'Conferma la disiscrizione con un clic o modifica le tue preferenze.',
    loadingMessage: 'Elaborazione disiscrizione...',
    confirmButton: 'Conferma disiscrizione',
    submittingButton: 'Elaborazione...',
    successTitle: 'Disiscrizione completata',
    successDetail: 'Non riceverai più email dalla newsletter Borșa.ro.',
    alreadyUnsubscribedDetail: 'Questo indirizzo era già disiscritto dalla newsletter Borșa.ro.',
    missingTokenTitle: 'Link di disiscrizione incompleto',
    missingTokenDetail:
      'Il token di disiscrizione è mancante o non valido. Usa il link ricevuto via email.',
    preferencesCta: 'Modifica preferenze',
    resubscribeCta: 'Iscriviti nuovamente dal footer',
    backHomeCta: 'Torna a Borșa.ro',
  },
};

const NEWSLETTER_DICTIONARIES: Record<ContentLocale, NewsletterDictionary> = {
  ro: roNewsletter,
  en: enNewsletter,
  it: itNewsletter,
};

export function getNewsletterDictionary(locale: string | null | undefined): NewsletterDictionary {
  return NEWSLETTER_DICTIONARIES[resolveLocale(locale)];
}
