import { z } from 'zod';

export const USER_ROLES = [
  'visitor',
  'member',
  'contributor',
  'business_owner',
  'moderator',
  'admin',
] as const;

export const UserRoleSchema = z.enum(USER_ROLES);

export type UserRole = z.infer<typeof UserRoleSchema>;
