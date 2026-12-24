import { z } from 'zod';

export const HealthQuerySchema = z.strictObject({
  verbose: z.enum(['true', 'false']).optional(),
});

export type HealthQuery = z.infer<typeof HealthQuerySchema>;
