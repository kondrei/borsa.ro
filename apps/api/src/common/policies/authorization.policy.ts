import type { Request } from 'express';
import type { AuthenticatedUser } from '../ports/user-read.port.js';

export interface PolicyContext {
  readonly user: AuthenticatedUser;
  readonly request: Request;
}

export interface AuthorizationPolicy {
  canAccess(context: PolicyContext): boolean | Promise<boolean>;
}

export type PolicyConstructor = new (...args: never[]) => AuthorizationPolicy;
