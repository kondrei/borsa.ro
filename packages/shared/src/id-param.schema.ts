import { z } from 'zod';

/**
 * PostgreSQL `integer` (`int4`) primary keys are generated via `GENERATED ALWAYS AS IDENTITY`
 * starting at `1` and returned natively as JavaScript `number` values by `node-postgres` (`pg`).
 */
export const MAX_INT32_ID = 2_147_483_647;

export const EntityIdSchema = z
  .number()
  .int('ID must be a positive 32-bit integer')
  .min(1, 'ID must be a positive 32-bit integer')
  .max(MAX_INT32_ID, 'ID exceeds maximum signed 32-bit integer value')
  .meta({ example: 1 });

export type EntityId = z.infer<typeof EntityIdSchema>;

export const EntityIdParamSchema = z.coerce
  .number()
  .int('ID must be a positive 32-bit integer')
  .min(1, 'ID must be a positive 32-bit integer')
  .max(MAX_INT32_ID, 'ID exceeds maximum signed 32-bit integer value')
  .meta({ example: 1 });

export const IdParamSchema = z.strictObject({
  id: EntityIdParamSchema,
});

export type IdParam = z.infer<typeof IdParamSchema>;
