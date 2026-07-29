import { CURRENCY_VALUES } from '@ssms/shared';
import 'dotenv/config';
import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  CLIENT_URL: z.string().url(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  DEFAULT_CURRENCY: z.enum(CURRENCY_VALUES).default('SSP'),
});

export function validateEnv(source = process.env) {
  return envSchema.parse(source);
}

const testDefaults = {
  NODE_ENV: 'test',
  PORT: 4000,
  MONGODB_URI: 'mongodb://localhost:27017/ssms_test',
  JWT_ACCESS_SECRET: 'test-access-secret-value',
  JWT_REFRESH_SECRET: 'test-refresh-secret-value',
  CLIENT_URL: 'http://localhost:5173',
  RATE_LIMIT_WINDOW_MS: 900000,
  RATE_LIMIT_MAX: 100,
  DEFAULT_CURRENCY: 'SSP',
};

export const env = validateEnv(
  process.env.NODE_ENV === 'test' ? { ...testDefaults, ...process.env } : process.env,
);
