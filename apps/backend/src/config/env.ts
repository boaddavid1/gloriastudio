import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env from backend root or monorepo root if present
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z
    .string()
    .default('4000')
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0 && val < 65536, {
      message: 'PORT must be a valid port number between 1 and 65535',
    }),
  DB_HOST: z.string().min(1, 'DB_HOST is required').default('localhost'),
  DB_PORT: z
    .string()
    .default('3306')
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0 && val < 65536, {
      message: 'DB_PORT must be a valid port number between 1 and 65535',
    }),
  DB_USER: z.string().min(1, 'DB_USER is required').default('root'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1, 'DB_NAME is required').default('elearning_studio'),
  DB_CONNECTION_LIMIT: z
    .string()
    .default('10')
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0, {
      message: 'DB_CONNECTION_LIMIT must be a positive integer',
    }),
  DB_WAIT_FOR_CONNECTIONS: z
    .string()
    .default('true')
    .transform((val) => val === 'true'),
  DB_QUEUE_LIMIT: z
    .string()
    .default('0')
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val >= 0, {
      message: 'DB_QUEUE_LIMIT must be a non-negative integer',
    }),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters long').default('dev_gloria_jwt_secret_key_32chars_min!'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_DAYS: z
    .string()
    .default('7')
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0, {
      message: 'REFRESH_TOKEN_EXPIRES_DAYS must be a positive integer',
    }),
  AI_PROVIDER: z.enum(['gemini', 'openai', 'ollama', 'mock', 'unavailable']).default('gemini'),
  GEMINI_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('gemini-1.5-flash'),
  AI_MAX_REQUEST_LENGTH: z.coerce.number().int().default(4000),
  AI_DAILY_USER_LIMIT: z.coerce.number().int().default(50),
  AI_TIMEOUT_MS: z.coerce.number().int().default(20000),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().optional(),
  FRONTEND_URL: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((val) => (val === undefined || val.trim() === '' ? undefined : val.trim().toLowerCase() === 'true')),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, unknown> = process.env): Env {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const errorMessages = parsed.error.issues
      .map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Environment validation failed:\n${errorMessages}`);
  }
  return parsed.data;
}

export const env = validateEnv();

