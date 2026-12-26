import { z } from 'zod';
import { ROLE_GROUPS, USER_ROLE, USER_ROLES } from './enums.js';

export { ROLE_GROUPS, USER_ROLE, USER_ROLES };

export const UserRoleSchema = z.enum(USER_ROLES);

export type UserRole = z.infer<typeof UserRoleSchema>;
