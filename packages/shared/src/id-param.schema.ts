import { z } from 'zod';

export const IdParamSchema = z.strictObject({
  id: z.uuid(),
});

export type IdParam = z.infer<typeof IdParamSchema>;
