import { CURRENCY_VALUES } from '@ssms/shared';
import 'dotenv/config';
import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'Expected a PostgreSQL URL.'),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  COOKIE_NAME: z.string().min(1).default('ssms_refresh'),
  COOKIE_SECURE: z.coerce.boolean().default(false),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  PASSWORD_MIN_LENGTH: z.coerce.number().int().min(8).default(10),
  CLIENT_URL: z.string().url(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  DEFAULT_CURRENCY: z.enum(CURRENCY_VALUES).default('SLE'),
  BACKUP_DIR: z.string().min(1).default('./backups'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  RELEASE_VERSION: z.string().min(1).default('1.0.0-rc1'),
});

export function validateEnv(source = process.env) {
  return envSchema.parse(source);
}

const testDefaults = {
  NODE_ENV: 'test',
  PORT: 4000,
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ssms_test',
  JWT_ACCESS_SECRET: 'test-access-secret-value',
  JWT_REFRESH_SECRET: 'test-refresh-secret-value',
  JWT_ACCESS_TTL: '15m',
  JWT_REFRESH_TTL: '7d',
  COOKIE_NAME: 'ssms_refresh',
  COOKIE_SECURE: false,
  COOKIE_SAME_SITE: 'lax',
  PASSWORD_MIN_LENGTH: 10,
  CLIENT_URL: 'http://localhost:5173',
  RATE_LIMIT_WINDOW_MS: 900000,
  RATE_LIMIT_MAX: 100,
  DEFAULT_CURRENCY: 'SLE',
  BACKUP_DIR: './backups',
  LOG_LEVEL: 'info',
  RELEASE_VERSION: '1.0.0-rc1',
};

export const env = validateEnv(
  process.env.NODE_ENV === 'test' ? { ...testDefaults, ...process.env } : process.env,
);
