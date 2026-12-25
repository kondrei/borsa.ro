import { SetMetadata } from '@nestjs/common';
import type { PolicyConstructor } from '../policies/authorization.policy.js';

export const CHECK_POLICIES_KEY = 'checkPolicies';

export const CheckPolicies = (...policies: readonly PolicyConstructor[]) =>
  SetMetadata(CHECK_POLICIES_KEY, policies);
