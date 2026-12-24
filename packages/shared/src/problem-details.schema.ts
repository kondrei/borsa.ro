import { z } from 'zod';

export const ProblemDetailsErrorItemSchema = z.strictObject({
  field: z.string().min(1).optional(),
  message: z.string().min(1),
  code: z.string().min(1).optional(),
});

export type ProblemDetailsErrorItem = z.infer<typeof ProblemDetailsErrorItemSchema>;

export const ProblemDetailsSchema = z.strictObject({
  type: z.string().min(1),
  title: z.string().min(1),
  status: z.number().int().min(100).max(599),
  detail: z.string().min(1),
  instance: z.string().min(1),
  requestId: z.string().min(1),
  timestamp: z.iso.datetime(),
  errors: z.array(ProblemDetailsErrorItemSchema).optional(),
});

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;
