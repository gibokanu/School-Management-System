import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PrismaClient } from '@prisma/client';
import EmbeddedPostgres from 'embedded-postgres';

const TEMPLATE = 'ssms_template';
const apiRoot = fileURLToPath(new URL('../../', import.meta.url));

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function withDatabase(adminUrl, name) {
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  return url.href;
}

function applyMigrations(url) {
  const cli = createRequire(import.meta.url).resolve('prisma/build/index.js');
  execFileSync(process.execPath, [cli, 'migrate', 'deploy'], {
    cwd: apiRoot,
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    stdio: 'pipe',
  });
}

/** Starts a throwaway local PostgreSQL server with a fully migrated template. */
export async function startTestPostgres() {
  const directory = await mkdtemp(join(tmpdir(), 'ssms-postgres-'));
  const port = await freePort();
  const server = new EmbeddedPostgres({
    databaseDir: join(directory, 'data'),
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
    onError: () => {},
  });
  const stop = async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  try {
    await server.initialise();
    await server.start();
    await server.createDatabase(TEMPLATE);
    const adminUrl = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`;
    applyMigrations(withDatabase(adminUrl, TEMPLATE));
    return { adminUrl, stop };
  } catch (error) {
    await stop().catch(() => {});
    throw error;
  }
}

/** Creates an empty, migrated database and returns its connection URL. */
export async function createTestDatabase(adminUrl) {
  const name = `ssms_${randomUUID().replaceAll('-', '')}`;
  const admin = new PrismaClient({ datasourceUrl: adminUrl });
  try {
    for (let attempt = 1; ; attempt += 1) {
      try {
        await admin.$executeRawUnsafe(`CREATE DATABASE "${name}" TEMPLATE "${TEMPLATE}"`);
        return withDatabase(adminUrl, name);
      } catch (error) {
        // PostgreSQL refuses to copy a template while another copy is running.
        if (attempt === 40) throw error;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
  } finally {
    await admin.$disconnect();
  }
}

/**
 * Runs a script's self-test against a throwaway server. `load` must import the
 * application lazily, because the Prisma client reads DATABASE_URL on import.
 */
export async function withTestDatabase(load) {
  const postgres = await startTestPostgres();
  try {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = await createTestDatabase(postgres.adminUrl);
    const { disconnectDatabase } = await import('../db/prisma.js');
    try {
      return await load();
    } finally {
      await disconnectDatabase();
    }
  } finally {
    await postgres.stop();
  }
}
