import type { AuthNoticeCode } from '@/lib/auth/redirect';
import type { ContentLocale } from './config';
import { resolveLocale } from './config';

export interface AuthDictionary {
  common: {
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    newPasswordLabel: string;
    currentPasswordLabel: string;
    showPasswordLabel: string;
    hidePasswordLabel: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    tokenLabel: string;
    submitting: string;
    backToHome: string;
    backToLogin: string;
    requestIdLabel: string;
    rateLimitPrefix: string;
    rateLimitSecondsSuffix: string;
    genericError: string;
    oauthDivider: string;
    oauthContinueGoogle: string;
    oauthContinueFacebook: string;
    oauthUnavailableNote: string;
  };
  notices: Record<AuthNoticeCode, string>;
  roles: {
    visitor: string;
    member: string;
    contributor: string;
    business_owner: string;
    moderator: string;
    admin: string;
  };
  statuses: {
    active: string;
    pending_verification: string;
    suspended: string;
  };
  login: {
    title: string;
    subtitle: string;
    submitCta: string;
    forgotPasswordLink: string;
    noAccountPrompt: string;
    registerLink: string;
    invalidCredentialsFallback: string;
    suspendedFallback: string;
  };
  register: {
    title: string;
    subtitle: string;
    submitCta: string;
    passwordHint: string;
    hasAccountPrompt: string;
    loginLink: string;
  };
  forgotPassword: {
    title: string;
    subtitle: string;
    submitCta: string;
    successTitle: string;
    successBody: string;
  };
  resetPassword: {
    title: string;
    subtitle: string;
    submitCta: string;
    missingTokenTitle: string;
    missingTokenBody: string;
    requestNewLinkCta: string;
    successTitle: string;
    successBody: string;
  };
  verifyEmail: {
    title: string;
    subtitle: string;
    verifying: string;
    missingTokenTitle: string;
    missingTokenBody: string;
    successTitle: string;
    successBody: string;
    errorTitle: string;
    resendCta: string;
    resendSuccess: string;
    resendRequiresAuth: string;
    goToAccountCta: string;
  };
  acceptInvitation: {
    title: string;
    subtitle: string;
    submitCta: string;
    displayNameOptionalHint: string;
    missingTokenTitle: string;
    missingTokenBody: string;
  };
  oauthCallback: {
    title: string;
    processing: string;
    missingParamsTitle: string;
    missingParamsBody: string;
    errorTitle: string;
    suspendedError: string;
    unconfiguredError: string;
    retryLoginCta: string;
  };
  unauthorized: {
    badge: string;
    title: string;
    description: string;
    currentRoleLabel: string;
    goAccountCta: string;
    goHomeCta: string;
  };
  account: {
    title: string;
    subtitle: string;
    tabs: {
      profile: string;
      security: string;
      sessions: string;
    };
    profile: {
      sectionTitle: string;
      sectionSubtitle: string;
      saveCta: string;
      savedSuccess: string;
      emailVerifiedBadge: string;
      emailUnverifiedBadge: string;
      resendVerificationCta: string;
      verificationSentNotice: string;
      memberSinceLabel: string;
      lastLoginLabel: string;
      roleLabel: string;
      statusLabel: string;
      dashboardsTitle: string;
      dashboardsSubtitle: string;
      ownerDashboardLink: string;
      moderatorDashboardLink: string;
      adminDashboardLink: string;
    };
    security: {
      changePasswordTitle: string;
      changePasswordSubtitle: string;
      submitCta: string;
      changedSuccessPrefix: string;
      changedSuccessSuffix: string;
      signOutTitle: string;
      signOutSubtitle: string;
      signOutCurrentCta: string;
      signOutAllCta: string;
      oauthTitle: string;
      oauthSubtitle: string;
      oauthConfiguredBadge: string;
      oauthNotConfiguredBadge: string;
    };
    sessions: {
      sectionTitle: string;
      sectionSubtitle: string;
      refreshListCta: string;
      loading: string;
      empty: string;
      currentBadge: string;
      revokeCta: string;
      revoking: string;
      revokedNotice: string;
      ipLabel: string;
      createdAtLabel: string;
      lastUsedLabel: string;
      expiresAtLabel: string;
      unknownDevice: string;
      unknownIp: string;
      neverUsed: string;
    };
  };
  dashboardScaffold: {
    badge: string;
    titlePrefix: string;
    ownerTitle: string;
    moderatorTitle: string;
    adminTitle: string;
    hubTitle: string;
    description: string;
    signedInAs: string;
    backToAccount: string;
  };
}

const roAuthDictionary: AuthDictionary = {
  common: {
    emailLabel: 'Adresă de email',
    emailPlaceholder: 'nume@exemplu.ro',
    passwordLabel: 'Parolă',
    passwordPlaceholder: '••••••••••',
    newPasswordLabel: 'Parolă nouă',
    currentPasswordLabel: 'Parolă actuală',
    showPasswordLabel: 'Afișează parola',
    hidePasswordLabel: 'Ascunde parola',
    displayNameLabel: 'Nume afișat',
    displayNamePlaceholder: 'Ex. Andrei Popescu',
    tokenLabel: 'Cod de confirmare',
    submitting: 'Se procesează...',
    backToHome: 'Înapoi la Borșa.ro',
    backToLogin: 'Înapoi la autentificare',
    requestIdLabel: 'ID cerere',
    rateLimitPrefix: 'Prea multe încercări. Încearcă din nou în',
    rateLimitSecondsSuffix: 'secunde.',
    genericError: 'A apărut o eroare neașteptată. Te rugăm să încerci din nou.',
    oauthDivider: 'sau continuă cu',
    oauthContinueGoogle: 'Continuă cu Google',
    oauthContinueFacebook: 'Continuă cu Facebook',
    oauthUnavailableNote: 'Autentificarea prin Google și Facebook nu este configurată momentan.',
  },
  notices: {
    session_expired: 'Sesiunea ta a expirat. Te rugăm să te autentifici din nou.',
    session_revoked:
      'Sesiunea ta a fost revocată din motive de securitate. Autentifică-te din nou pentru a continua.',
    account_suspended:
      'Contul tău este suspendat momentan. Contactează echipa Borșa.ro pentru asistență.',
    password_reset: 'Parola a fost resetată cu succes. Te poți autentifica acum cu noua parolă.',
    email_verified: 'Adresa de email a fost confirmată cu succes.',
    signed_out: 'Te-ai deconectat cu succes din contul tău.',
  },
  roles: {
    visitor: 'Vizitator',
    member: 'Membru',
    contributor: 'Contributor',
    business_owner: 'Proprietar afacere',
    moderator: 'Moderator',
    admin: 'Administrator',
  },
  statuses: {
    active: 'Activ',
    pending_verification: 'În așteptarea verificării',
    suspended: 'Suspendat',
  },
  login: {
    title: 'Autentificare în Borșa.ro',
    subtitle: 'Accesează contul tău pentru profil, sesiuni active și funcționalități comunitare.',
    submitCta: 'Autentifică-te',
    forgotPasswordLink: 'Ai uitat parola?',
    noAccountPrompt: 'Nu ai încă un cont?',
    registerLink: 'Creează cont gratuit',
    invalidCredentialsFallback: 'Emailul sau parola nu sunt corecte.',
    suspendedFallback: 'Contul este suspendat și nu poate fi accesat.',
  },
  register: {
    title: 'Creează cont pe Borșa.ro',
    subtitle: 'Alătură-te comunității din Borșa cu un cont gratuit și securizat.',
    submitCta: 'Creează cont',
    passwordHint: 'Minim 10 caractere. Recomandăm o frază de acces unică.',
    hasAccountPrompt: 'Ai deja un cont?',
    loginLink: 'Autentifică-te',
  },
  forgotPassword: {
    title: 'Resetare parolă',
    subtitle: 'Introdu adresa de email asociată contului și îți vom trimite un link de resetare.',
    submitCta: 'Trimite linkul de resetare',
    successTitle: 'Verifică inbox-ul',
    successBody:
      'Dacă există un cont asociat acestei adrese de email, am trimis instrucțiunile de resetare a parolei.',
  },
  resetPassword: {
    title: 'Setează o parolă nouă',
    subtitle:
      'Alege o parolă sigură de cel puțin 10 caractere. Toate sesiunile active vor fi închise.',
    submitCta: 'Salvează parola nouă',
    missingTokenTitle: 'Link de resetare incomplet',
    missingTokenBody:
      'Lipsește codul de resetare din adresă. Solicită un nou link pentru resetarea parolei.',
    requestNewLinkCta: 'Solicită un link nou',
    successTitle: 'Parolă actualizată',
    successBody: 'Parola ta a fost schimbată. Te redirecționăm către pagina de autentificare...',
  },
  verifyEmail: {
    title: 'Verificare adresă de email',
    subtitle: 'Confirmăm adresa ta de email pentru securitatea contului.',
    verifying: 'Se verifică adresa de email...',
    missingTokenTitle: 'Cod de verificare lipsă',
    missingTokenBody:
      'Linkul de verificare nu conține un cod valid. Poți solicita retrimiterea emailului de verificare.',
    successTitle: 'Email verificat cu succes',
    successBody: 'Adresa ta de email a fost confirmată și contul tău este complet activ.',
    errorTitle: 'Verificarea nu a reușit',
    resendCta: 'Retrimite emailul de verificare',
    resendSuccess: 'Am retrimis emailul de verificare către adresa ta.',
    resendRequiresAuth: 'Autentifică-te mai întâi pentru a solicita un nou email de verificare.',
    goToAccountCta: 'Mergi la contul meu',
  },
  acceptInvitation: {
    title: 'Acceptă invitația Borșa.ro',
    subtitle: 'Setează parola pentru a-ți activa contul creat de un administrator.',
    submitCta: 'Activează contul',
    displayNameOptionalHint: 'Opțional — poți păstra numele stabilit în invitație.',
    missingTokenTitle: 'Link de invitație incomplet',
    missingTokenBody:
      'Lipsește codul de invitație din URL. Verifică linkul primit pe email sau contactează un administrator.',
  },
  oauthCallback: {
    title: 'Finalizare autentificare externă',
    processing: 'Validăm datele primite de la furnizorul de autentificare...',
    missingParamsTitle: 'Parametri OAuth lipsă',
    missingParamsBody: 'Răspunsul de autentificare nu conține parametrii necesari (code și state).',
    errorTitle: 'Autentificarea externă a eșuat',
    suspendedError: 'Acest cont este suspendat și nu se poate autentifica.',
    unconfiguredError: 'Acest furnizor de autentificare nu este configurat pe server.',
    retryLoginCta: 'Înapoi la autentificare',
  },
  unauthorized: {
    badge: '403 · Acces restricționat',
    title: 'Nu ai permisiunea necesară pentru această secțiune',
    description:
      'Contul tău este autentificat, dar rolul actual nu permite accesul în acest panou.',
    currentRoleLabel: 'Rol actual',
    goAccountCta: 'Înapoi la contul meu',
    goHomeCta: 'Mergi la pagina principală',
  },
  account: {
    title: 'Contul meu',
    subtitle: 'Gestionează profilul personal, securitatea parolei și sesiunile active.',
    tabs: {
      profile: 'Profil',
      security: 'Securitate',
      sessions: 'Sesiuni active',
    },
    profile: {
      sectionTitle: 'Informații profil',
      sectionSubtitle: 'Actualizează numele afișat pe platforma Borșa.ro.',
      saveCta: 'Salvează modificările',
      savedSuccess: 'Profilul a fost actualizat cu succes.',
      emailVerifiedBadge: 'Email verificat',
      emailUnverifiedBadge: 'Email neverificat',
      resendVerificationCta: 'Retrimite emailul de verificare',
      verificationSentNotice: 'Am trimis un nou link de verificare pe adresa ta de email.',
      memberSinceLabel: 'Membru din',
      lastLoginLabel: 'Ultima autentificare',
      roleLabel: 'Rol cont',
      statusLabel: 'Stare cont',
      dashboardsTitle: 'Panouri dedicate rolului tău',
      dashboardsSubtitle: 'Acces rapid către secțiunile protejate disponibile contului tău.',
      ownerDashboardLink: 'Panou Proprietar',
      moderatorDashboardLink: 'Panou Moderator',
      adminDashboardLink: 'Panou Administrator',
    },
    security: {
      changePasswordTitle: 'Schimbare parolă',
      changePasswordSubtitle:
        'La schimbarea parolei, toate celelalte sesiuni active vor fi deconectate automat.',
      submitCta: 'Actualizează parola',
      changedSuccessPrefix: 'Parola a fost actualizată cu succes. Sesiuni închise:',
      changedSuccessSuffix: '',
      signOutTitle: 'Deconectare sesiuni',
      signOutSubtitle:
        'Închide sesiunea de pe acest dispozitiv sau revocă toate dispozitivele conectate.',
      signOutCurrentCta: 'Deconectează acest dispozitiv',
      signOutAllCta: 'Deconectează toate dispozitivele',
      oauthTitle: 'Conturi conectate (OAuth)',
      oauthSubtitle: 'Starea furnizorilor externi de autentificare configurați pe platformă.',
      oauthConfiguredBadge: 'Configurat',
      oauthNotConfiguredBadge: 'Indisponibil momentan',
    },
    sessions: {
      sectionTitle: 'Sesiuni active',
      sectionSubtitle: 'Monitorizează dispozitivele conectate și revocă accesul oricând.',
      refreshListCta: 'Reîmprospătează',
      loading: 'Se încarcă sesiunile active...',
      empty: 'Nu există sesiuni active de afișat.',
      currentBadge: 'Sesiunea curentă',
      revokeCta: 'Revocă',
      revoking: 'Se revocă...',
      revokedNotice: 'Sesiunea selectată a fost revocată.',
      ipLabel: 'Adresă IP',
      createdAtLabel: 'Creată la',
      lastUsedLabel: 'Ultima activitate',
      expiresAtLabel: 'Expiră la',
      unknownDevice: 'Dispozitiv necunoscut',
      unknownIp: 'Indisponibil',
      neverUsed: 'Neutilizată încă',
    },
  },
  dashboardScaffold: {
    badge: 'Acces verificat RBAC',
    titlePrefix: 'Panou',
    ownerTitle: 'Panou Proprietar Afacere',
    moderatorTitle: 'Panou Moderator',
    adminTitle: 'Panou Administrator',
    hubTitle: 'Panou de Administrare',
    description:
      'Această rută este protejată prin middleware și verificare server-side a rolului. Modulele operaționale complete vor fi activate în Capitolul 6.',
    signedInAs: 'Autentificat ca',
    backToAccount: 'Înapoi la contul meu',
  },
};

const enAuthDictionary: AuthDictionary = {
  common: {
    emailLabel: 'Email address',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: '••••••••••',
    newPasswordLabel: 'New password',
    currentPasswordLabel: 'Current password',
    showPasswordLabel: 'Show password',
    hidePasswordLabel: 'Hide password',
    displayNameLabel: 'Display name',
    displayNamePlaceholder: 'e.g. Andrei Popescu',
    tokenLabel: 'Confirmation token',
    submitting: 'Processing...',
    backToHome: 'Back to Borșa.ro',
    backToLogin: 'Back to sign in',
    requestIdLabel: 'Request ID',
    rateLimitPrefix: 'Too many attempts. Please try again in',
    rateLimitSecondsSuffix: 'seconds.',
    genericError: 'An unexpected error occurred. Please try again.',
    oauthDivider: 'or continue with',
    oauthContinueGoogle: 'Continue with Google',
    oauthContinueFacebook: 'Continue with Facebook',
    oauthUnavailableNote: 'Google and Facebook sign-in are not configured yet.',
  },
  notices: {
    session_expired: 'Your session has expired. Please sign in again.',
    session_revoked:
      'Your session was revoked for security reasons. Please sign in again to continue.',
    account_suspended:
      'Your account is currently suspended. Contact the Borșa.ro team for assistance.',
    password_reset: 'Your password has been reset. You can now sign in with your new password.',
    email_verified: 'Your email address has been verified.',
    signed_out: 'You have signed out safely.',
  },
  roles: {
    visitor: 'Visitor',
    member: 'Member',
    contributor: 'Contributor',
    business_owner: 'Business Owner',
    moderator: 'Moderator',
    admin: 'Administrator',
  },
  statuses: {
    active: 'Active',
    pending_verification: 'Pending verification',
    suspended: 'Suspended',
  },
  login: {
    title: 'Sign in to Borșa.ro',
    subtitle: 'Access your profile, active sessions, and community account tools.',
    submitCta: 'Sign in',
    forgotPasswordLink: 'Forgot password?',
    noAccountPrompt: 'New to Borșa.ro?',
    registerLink: 'Create a free account',
    invalidCredentialsFallback: 'Invalid email address or password.',
    suspendedFallback: 'This account is suspended and cannot sign in.',
  },
  register: {
    title: 'Create your Borșa.ro account',
    subtitle: 'Join the Borșa community with a secure free account.',
    submitCta: 'Create account',
    passwordHint: 'At least 10 characters. Use a unique passphrase.',
    hasAccountPrompt: 'Already have an account?',
    loginLink: 'Sign in',
  },
  forgotPassword: {
    title: 'Reset your password',
    subtitle: 'Enter your account email and we will send a single-use reset link.',
    submitCta: 'Send reset link',
    successTitle: 'Check your inbox',
    successBody:
      'If an account exists for that email address, password reset instructions have been sent.',
  },
  resetPassword: {
    title: 'Choose a new password',
    subtitle:
      'Enter a strong password of at least 10 characters. All active sessions will be revoked.',
    submitCta: 'Update password',
    missingTokenTitle: 'Incomplete reset link',
    missingTokenBody: 'The reset token is missing from the URL. Request a new password reset link.',
    requestNewLinkCta: 'Request a new link',
    successTitle: 'Password updated',
    successBody: 'Your password has been reset. Redirecting you to sign in...',
  },
  verifyEmail: {
    title: 'Verify email address',
    subtitle: 'Confirming your email address to secure your account.',
    verifying: 'Verifying your email address...',
    missingTokenTitle: 'Missing verification token',
    missingTokenBody:
      'The verification link does not contain a valid token. You can request a fresh verification email.',
    successTitle: 'Email verified',
    successBody: 'Your email address is confirmed and your account is fully active.',
    errorTitle: 'Verification failed',
    resendCta: 'Resend verification email',
    resendSuccess: 'A new verification email has been sent to your address.',
    resendRequiresAuth: 'Please sign in first to request a new verification email.',
    goToAccountCta: 'Go to my account',
  },
  acceptInvitation: {
    title: 'Accept Borșa.ro invitation',
    subtitle: 'Set your password to activate the account created by an administrator.',
    submitCta: 'Activate account',
    displayNameOptionalHint: 'Optional — keep the name assigned in your invitation.',
    missingTokenTitle: 'Incomplete invitation link',
    missingTokenBody:
      'The invitation token is missing from the URL. Check your email link or contact an administrator.',
  },
  oauthCallback: {
    title: 'Completing external sign-in',
    processing: 'Validating your authentication response...',
    missingParamsTitle: 'Missing OAuth parameters',
    missingParamsBody: 'The callback URL is missing the required code and state parameters.',
    errorTitle: 'External sign-in failed',
    suspendedError: 'This account is suspended and cannot sign in.',
    unconfiguredError: 'This OAuth provider is not configured on the server.',
    retryLoginCta: 'Back to sign in',
  },
  unauthorized: {
    badge: '403 · Access restricted',
    title: 'You do not have permission to view this area',
    description:
      'You are signed in, but your current role does not grant access to this dashboard.',
    currentRoleLabel: 'Current role',
    goAccountCta: 'Back to my account',
    goHomeCta: 'Go to homepage',
  },
  account: {
    title: 'My account',
    subtitle: 'Manage your profile details, password security, and active sessions.',
    tabs: {
      profile: 'Profile',
      security: 'Security',
      sessions: 'Active sessions',
    },
    profile: {
      sectionTitle: 'Profile details',
      sectionSubtitle: 'Update how your display name appears across Borșa.ro.',
      saveCta: 'Save changes',
      savedSuccess: 'Profile updated successfully.',
      emailVerifiedBadge: 'Email verified',
      emailUnverifiedBadge: 'Email unverified',
      resendVerificationCta: 'Resend verification email',
      verificationSentNotice: 'A new verification link has been sent to your email address.',
      memberSinceLabel: 'Member since',
      lastLoginLabel: 'Last sign-in',
      roleLabel: 'Account role',
      statusLabel: 'Account status',
      dashboardsTitle: 'Role dashboards',
      dashboardsSubtitle: 'Quick links to protected portals available to your role.',
      ownerDashboardLink: 'Owner Dashboard',
      moderatorDashboardLink: 'Moderator Dashboard',
      adminDashboardLink: 'Admin Dashboard',
    },
    security: {
      changePasswordTitle: 'Change password',
      changePasswordSubtitle:
        'Updating your password automatically signs out all other active sessions.',
      submitCta: 'Update password',
      changedSuccessPrefix: 'Password updated successfully. Other sessions revoked:',
      changedSuccessSuffix: '',
      signOutTitle: 'Sign out',
      signOutSubtitle: 'Sign out of this device or revoke every active session across devices.',
      signOutCurrentCta: 'Sign out this device',
      signOutAllCta: 'Sign out all devices',
      oauthTitle: 'Connected accounts (OAuth)',
      oauthSubtitle: 'Availability of external identity providers on this server.',
      oauthConfiguredBadge: 'Configured',
      oauthNotConfiguredBadge: 'Not configured',
    },
    sessions: {
      sectionTitle: 'Active sessions',
      sectionSubtitle: 'Review signed-in devices and revoke access at any time.',
      refreshListCta: 'Refresh',
      loading: 'Loading active sessions...',
      empty: 'No active sessions found.',
      currentBadge: 'Current session',
      revokeCta: 'Revoke',
      revoking: 'Revoking...',
      revokedNotice: 'Selected session has been revoked.',
      ipLabel: 'IP address',
      createdAtLabel: 'Created',
      lastUsedLabel: 'Last active',
      expiresAtLabel: 'Expires',
      unknownDevice: 'Unknown device',
      unknownIp: 'Unavailable',
      neverUsed: 'Not used yet',
    },
  },
  dashboardScaffold: {
    badge: 'RBAC Verified',
    titlePrefix: 'Dashboard',
    ownerTitle: 'Business Owner Dashboard',
    moderatorTitle: 'Moderator Dashboard',
    adminTitle: 'Admin Dashboard',
    hubTitle: 'Management Dashboard',
    description:
      'This route is protected by Edge middleware and server-side role verification. Full operational tools will ship in Chapter 6.',
    signedInAs: 'Signed in as',
    backToAccount: 'Back to my account',
  },
};

const itAuthDictionary: AuthDictionary = {
  common: {
    emailLabel: 'Indirizzo email',
    emailPlaceholder: 'nome@esempio.it',
    passwordLabel: 'Password',
    passwordPlaceholder: '••••••••••',
    newPasswordLabel: 'Nuova password',
    currentPasswordLabel: 'Password attuale',
    showPasswordLabel: 'Mostra password',
    hidePasswordLabel: 'Nascondi password',
    displayNameLabel: 'Nome visualizzato',
    displayNamePlaceholder: 'Es. Marco Rossi',
    tokenLabel: 'Token di conferma',
    submitting: 'Elaborazione...',
    backToHome: 'Torna a Borșa.ro',
    backToLogin: 'Torna al login',
    requestIdLabel: 'ID richiesta',
    rateLimitPrefix: 'Troppi tentativi. Riprova tra',
    rateLimitSecondsSuffix: 'secondi.',
    genericError: 'Si è verificato un errore imprevisto. Riprova.',
    oauthDivider: 'oppure continua con',
    oauthContinueGoogle: 'Continua con Google',
    oauthContinueFacebook: 'Continua con Facebook',
    oauthUnavailableNote: "L'accesso con Google e Facebook non è attualmente configurato.",
  },
  notices: {
    session_expired: 'La tua sessione è scaduta. Effettua nuovamente il login.',
    session_revoked:
      'La tua sessione è stata revocata per motivi di sicurezza. Accedi di nuovo per continuare.',
    account_suspended:
      'Il tuo account è attualmente sospeso. Contatta il team di Borșa.ro per assistenza.',
    password_reset:
      'La password è stata reimpostata con successo. Ora puoi accedere con la nuova password.',
    email_verified: 'Il tuo indirizzo email è stato verificato con successo.',
    signed_out: 'Hai effettuato la disconnessione in sicurezza.',
  },
  roles: {
    visitor: 'Visitatore',
    member: 'Membro',
    contributor: 'Collaboratore',
    business_owner: 'Titolare attività',
    moderator: 'Moderatore',
    admin: 'Amministratore',
  },
  statuses: {
    active: 'Attivo',
    pending_verification: 'In attesa di verifica',
    suspended: 'Sospeso',
  },
  login: {
    title: 'Accedi a Borșa.ro',
    subtitle: 'Accedi al tuo profilo, alle sessioni attive e agli strumenti della comunità.',
    submitCta: 'Accedi',
    forgotPasswordLink: 'Password dimenticata?',
    noAccountPrompt: 'Non hai ancora un account?',
    registerLink: 'Crea un account gratuito',
    invalidCredentialsFallback: 'Email o password non validi.',
    suspendedFallback: 'Questo account è sospeso e non può accedere.',
  },
  register: {
    title: 'Crea il tuo account Borșa.ro',
    subtitle: 'Unisciti alla comunità di Borșa con un account gratuito e sicuro.',
    submitCta: 'Crea account',
    passwordHint: 'Almeno 10 caratteri. Consigliamo una frase segreta unica.',
    hasAccountPrompt: 'Hai già un account?',
    loginLink: 'Accedi',
  },
  forgotPassword: {
    title: 'Reimposta password',
    subtitle: 'Inserisci la tua email e ti invieremo un link monouso per reimpostare la password.',
    submitCta: 'Invia link di recupero',
    successTitle: 'Controlla la posta',
    successBody:
      'Se esiste un account associato a questa email, abbiamo inviato le istruzioni di recupero.',
  },
  resetPassword: {
    title: 'Scegli una nuova password',
    subtitle:
      'Inserisci una password sicura di almeno 10 caratteri. Tutte le sessioni attive verranno chiuse.',
    submitCta: 'Aggiorna password',
    missingTokenTitle: 'Link di recupero incompleto',
    missingTokenBody:
      "Manca il token di recupero nell'URL. Richiedi un nuovo link per reimpostare la password.",
    requestNewLinkCta: 'Richiedi un nuovo link',
    successTitle: 'Password aggiornata',
    successBody: 'La tua password è stata reimpostata. Reindirizzamento al login...',
  },
  verifyEmail: {
    title: 'Verifica indirizzo email',
    subtitle: 'Stiamo confermando il tuo indirizzo email per la sicurezza del profilo.',
    verifying: 'Verifica email in corso...',
    missingTokenTitle: 'Token di verifica mancante',
    missingTokenBody:
      'Il link di verifica non contiene un token valido. Puoi richiedere una nuova email di verifica.',
    successTitle: 'Email verificata',
    successBody: 'Il tuo indirizzo email è stato confermato e il tuo account è attivo.',
    errorTitle: 'Verifica non riuscita',
    resendCta: 'Invia di nuovo email di verifica',
    resendSuccess: 'Abbiamo inviato una nuova email di verifica al tuo indirizzo.',
    resendRequiresAuth: 'Accedi prima per richiedere una nuova email di verifica.',
    goToAccountCta: 'Vai al mio account',
  },
  acceptInvitation: {
    title: 'Accetta invito Borșa.ro',
    subtitle: "Imposta una password per attivare l'account creato da un amministratore.",
    submitCta: 'Attiva account',
    displayNameOptionalHint: "Opzionale — puoi mantenere il nome indicato nell'invito.",
    missingTokenTitle: 'Link di invito incompleto',
    missingTokenBody:
      "Manca il token di invito nell'URL. Controlla l'email ricevuta o contatta un amministratore.",
  },
  oauthCallback: {
    title: 'Completamento accesso esterno',
    processing: 'Validazione della risposta di autenticazione in corso...',
    missingParamsTitle: 'Parametri OAuth mancanti',
    missingParamsBody: 'Mancano i parametri obbligatori code e state nel callback.',
    errorTitle: 'Accesso esterno non riuscito',
    suspendedError: 'Questo account è sospeso e non può accedere.',
    unconfiguredError: 'Questo provider OAuth non è configurato sul server.',
    retryLoginCta: 'Torna al login',
  },
  unauthorized: {
    badge: '403 · Accesso limitato',
    title: 'Non hai i permessi per accedere a questa sezione',
    description:
      'Sei autenticato, ma il tuo ruolo attuale non consente di visualizzare questo pannello.',
    currentRoleLabel: 'Ruolo attuale',
    goAccountCta: 'Torna al mio account',
    goHomeCta: 'Vai alla home',
  },
  account: {
    title: 'Il mio account',
    subtitle: 'Gestisci profilo personale, sicurezza della password e sessioni attive.',
    tabs: {
      profile: 'Profilo',
      security: 'Sicurezza',
      sessions: 'Sessioni attive',
    },
    profile: {
      sectionTitle: 'Dettagli profilo',
      sectionSubtitle: 'Aggiorna il nome visualizzato su Borșa.ro.',
      saveCta: 'Salva modifiche',
      savedSuccess: 'Profilo aggiornato con successo.',
      emailVerifiedBadge: 'Email verificata',
      emailUnverifiedBadge: 'Email non verificata',
      resendVerificationCta: 'Invia di nuovo email di verifica',
      verificationSentNotice: 'Abbiamo inviato un nuovo link di verifica alla tua email.',
      memberSinceLabel: 'Membro dal',
      lastLoginLabel: 'Ultimo accesso',
      roleLabel: 'Ruolo account',
      statusLabel: 'Stato account',
      dashboardsTitle: 'Pannelli del tuo ruolo',
      dashboardsSubtitle: 'Accesso rapido alle sezioni protette disponibili per il tuo account.',
      ownerDashboardLink: 'Pannello Titolare',
      moderatorDashboardLink: 'Pannello Moderatore',
      adminDashboardLink: 'Pannello Amministratore',
    },
    security: {
      changePasswordTitle: 'Cambia password',
      changePasswordSubtitle:
        'Aggiornando la password verranno disconnesse automaticamente tutte le altre sessioni.',
      submitCta: 'Aggiorna password',
      changedSuccessPrefix: 'Password aggiornata con successo. Altre sessioni revocate:',
      changedSuccessSuffix: '',
      signOutTitle: 'Disconnessione',
      signOutSubtitle: 'Esci da questo dispositivo o revoca tutte le sessioni attive.',
      signOutCurrentCta: 'Esci da questo dispositivo',
      signOutAllCta: 'Disconnetti tutti i dispositivi',
      oauthTitle: 'Account collegati (OAuth)',
      oauthSubtitle: 'Disponibilità dei provider di accesso esterni su questo server.',
      oauthConfiguredBadge: 'Configurato',
      oauthNotConfiguredBadge: 'Non configurato',
    },
    sessions: {
      sectionTitle: 'Sessioni attive',
      sectionSubtitle: 'Controlla i dispositivi connessi e revoca l’accesso in qualsiasi momento.',
      refreshListCta: 'Aggiorna',
      loading: 'Caricamento sessioni attive...',
      empty: 'Nessuna sessione attiva trovata.',
      currentBadge: 'Sessione corrente',
      revokeCta: 'Revoca',
      revoking: 'Revoca...',
      revokedNotice: 'La sessione selezionata è stata revocata.',
      ipLabel: 'Indirizzo IP',
      createdAtLabel: 'Creata il',
      lastUsedLabel: 'Ultima attività',
      expiresAtLabel: 'Scade il',
      unknownDevice: 'Dispositivo sconosciuto',
      unknownIp: 'Non disponibile',
      neverUsed: 'Mai utilizzata',
    },
  },
  dashboardScaffold: {
    badge: 'Accesso RBAC verificato',
    titlePrefix: 'Pannello',
    ownerTitle: 'Pannello Titolare Attività',
    moderatorTitle: 'Pannello Moderatore',
    adminTitle: 'Pannello Amministratore',
    hubTitle: 'Pannello di Gestione',
    description:
      'Questa rotta è protetta da middleware Edge e verifica server-side del ruolo. Gli strumenti operativi completi arriveranno nel Capitolo 6.',
    signedInAs: 'Autenticato come',
    backToAccount: 'Torna al mio account',
  },
};

const AUTH_DICTIONARIES: Record<ContentLocale, AuthDictionary> = {
  ro: roAuthDictionary,
  en: enAuthDictionary,
  it: itAuthDictionary,
};

export function getAuthDictionary(locale: string | null | undefined): AuthDictionary {
  return AUTH_DICTIONARIES[resolveLocale(locale)];
}
