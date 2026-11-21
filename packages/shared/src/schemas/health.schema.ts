import { z } from 'zod';

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  version: z.string(),
  uptimeSeconds: z.number().nonnegative(),
  timestamp: z.string().datetime({ offset: true }),
});

export const ReadinessResponseSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  service: z.string(),
  timestamp: z.string().datetime({ offset: true }),
  checks: z.object({
    database: z.object({
      status: z.enum(['connected', 'disconnected']),
      latencyMs: z.number().nonnegative().optional(),
      message: z.string().optional(),
    }),
  }),
});

