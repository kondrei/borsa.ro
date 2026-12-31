export {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  buildAccessCookieOptions,
  buildClearCookieOptions,
  buildRefreshCookieOptions,
  clearAuthCookies,
  readAuthCookiesFromRequest,
  readAuthCookiesFromStore,
  setAuthCookies,
  type AuthCookieOptions,
  type AuthCookiePair,
} from './cookies';
export { validateSameOriginMutation, type CsrfValidationResult } from './csrf';
export {
  isAccessTokenExpired,
  parseAccessTokenClaims,
  type AccessTokenClaims,
} from './jwt-payload';
export {
  AUTH_NOTICE_CODES,
  buildLoginPath,
  isAuthNoticeCode,
  sanitizeNextPath,
  type AuthNoticeCode,
  type LoginRedirectOptions,
} from './redirect';
export {
  ADMIN_DASHBOARD_ROLES,
  BILLING_DASHBOARD_ROLES,
  DASHBOARD_ROLE_RULES,
  GUEST_ONLY_AUTH_PREFIXES,
  MODERATION_DASHBOARD_ROLES,
  OWNER_DASHBOARD_ROLES,
  PROTECTED_ROUTE_PREFIXES,
  canAccessAdminDashboard,
  canAccessModerationDashboard,
  canAccessOwnerDashboard,
  getPrimaryDashboardPath,
  getRequiredRolesForPath,
  hasDashboardPortalAccess,
  hasRequiredRole,
  isGuestOnlyAuthPath,
  isProtectedPath,
  type DashboardRoleRule,
} from './roles';
export {
  coordinateServerRefresh,
  resetServerRefreshCoordinatorForTests,
} from './refresh-coordinator';
export {
  AUTH_ACTION_HEADER,
  buildBackendForwardHeaders,
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
  performBackendRefresh,
  problemFromError,
  type AuthenticatedBackendCallOptions,
  type BffAuthAction,
  type ParsedBodyResult,
} from './bff-proxy';
