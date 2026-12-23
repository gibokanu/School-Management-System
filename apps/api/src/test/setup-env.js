import { inject } from 'vitest';

import { createTestDatabase } from './test-postgres.js';

process.env.NODE_ENV = 'test';
process.env.PORT = '4000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-value';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-value';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL = '7d';
process.env.COOKIE_NAME = 'ssms_refresh';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';
process.env.PASSWORD_MIN_LENGTH = '10';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '1000';
process.env.DEFAULT_CURRENCY = 'SLE';
// Each test file gets its own empty database on the throwaway server.
process.env.DATABASE_URL = await createTestDatabase(inject('postgresAdminUrl'));
