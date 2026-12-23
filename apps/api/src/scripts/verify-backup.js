import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { isCliEntrypoint } from './script-entrypoint.js';

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

async function verifyBackupFile(path) {
  const { readBackup } = await import('./restore-database.js');
  const backup = await readBackup(path);
  const requiredCollections = ['schools', 'users', 'students', 'payments', 'receipts', 'auditlogs'];
  const missing = requiredCollections.filter((name) => !backup.collections[name]);
  if (missing.length) throw new Error(`Backup verification failed. Missing: ${missing.join(', ')}`);
  return {
    verified: true,
    path,
    collections: Object.keys(backup.collections).length,
    documents: Object.values(backup.collections).reduce((total, rows) => total + rows.length, 0),
  };
}

async function selfTest() {
  const { withTestDatabase } = await import('../test/test-postgres.js');
  return withTestDatabase(async () => {
    const { School } = await import('../models/School.js');
    const { backupDatabase } = await import('./backup-database.js');
    const dir = join(tmpdir(), `ssms-backup-verify-${Date.now()}`);
    await mkdir(dir, { recursive: true });
    try {
      await School.create({ name: 'Backup Verification School', code: 'BVS' });
      const result = await backupDatabase({ outputPath: join(dir, 'backup.json') });
      return await verifyBackupFile(result.path);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
}

if (isCliEntrypoint(import.meta.url)) {
  const file = argValue('--file');
  const runner = hasFlag('--self-test') ? selfTest() : verifyBackupFile(file);
  runner
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
