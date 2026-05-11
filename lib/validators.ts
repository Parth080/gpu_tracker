import { z } from 'zod';
import { SERVICES } from './constants';

const serviceValues = SERVICES.map((s) => s.value) as [string, ...string[]];

export const createInstanceSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name too long (max 120)'),
  description: z
    .string()
    .trim()
    .max(500, 'Description too long (max 500)')
    .optional()
    .default(''),
  service: z.enum(serviceValues, { message: 'Pick a service' }),
  gpuType: z
    .string()
    .trim()
    .min(1, 'GPU type is required')
    .max(60, 'GPU type too long (max 60)'),
  gpuCount: z.coerce
    .number()
    .int('GPU count must be a whole number')
    .min(1, 'GPU count must be at least 1')
    .max(64, 'GPU count too large (max 64)')
    .default(1),
});

export type CreateInstanceInput = z.infer<typeof createInstanceSchema>;
