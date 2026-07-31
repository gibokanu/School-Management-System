import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { School } from '../models/School.js';
import { backupDatabase } from './backup-database.js';
import { restoreDatabase } from './restore-database.js';
import { isCliEntrypoint } from './script-entrypoint.js';

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

async function selfTest() {
  const mongo = await MongoMemoryServer.create();
  const originalUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = mongo.getUri();
  const dir = join(tmpdir(), `ssms-restore-verify-${Date.now()}`);
  await mkdir(dir, { recursive: true });
  await mongoose.connect(process.env.MONGODB_URI);
  await School.create({ name: 'Restore Verification School', code: 'RVS', normalizedCode: 'RVS' });
  const backup = await backupDatabase({ outputPath: join(dir, 'backup.json') });
  await School.deleteMany({});
  await restoreDatabase({ inputPath: backup.path });
  const restoredSchools = await School.countDocuments({ normalizedCode: 'RVS' });
  await mongoose.disconnect();
  await rm(dir, { recursive: true, force: true });
  await mongo.stop();
  if (originalUri) process.env.MONGODB_URI = originalUri;
  if (restoredSchools !== 1) throw new Error('Restore verification failed.');
  return { verified: true, restoredSchools };
}

if (isCliEntrypoint(import.meta.url)) {
  const runner = hasFlag('--self-test')
    ? selfTest()
    : restoreDatabase({ inputPath: argValue('--file'), dryRun: true });
  runner
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
