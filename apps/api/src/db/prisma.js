import { PrismaClient } from '@prisma/client';

import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// Tests delete whole tables, so they must never reach a hosted database.
if (env.NODE_ENV === 'test' && !LOCAL_HOSTS.has(new URL(env.DATABASE_URL).hostname)) {
  throw new Error('NODE_ENV=test requires a local DATABASE_URL.');
}

export const prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });

let connected = false;

export async function connectDatabase() {
  if (connected) return prisma;
  await prisma.$connect();
  connected = true;
  logger.info('database_connected');
  return prisma;
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
  if (connected) logger.info('database_disconnected');
  connected = false;
}

export async function isDatabaseReady() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
