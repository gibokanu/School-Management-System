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

async function selfTest() {
  const { withTestDatabase } = await import('../test/test-postgres.js');
  return withTestDatabase(async () => {
    const { School } = await import('../models/School.js');
    const { User } = await import('../models/User.js');
    const { backupDatabase } = await import('./backup-database.js');
    const { restoreDatabase } = await import('./restore-database.js');
    const dir = join(tmpdir(), `ssms-restore-verify-${Date.now()}`);
    await mkdir(dir, { recursive: true });
    try {
      const school = await School.create({ name: 'Restore Verification School', code: 'RVS' });
      await User.create({
        schoolId: school._id,
        fullName: 'Restore Check',
        email: 'restore@example.com',
        role: 'school_admin',
        passwordHash: 'restore-check-hash',
      });
      const backup = await backupDatabase({ outputPath: join(dir, 'backup.json') });
      await School.deleteMany({});
      await User.deleteMany({});
      await restoreDatabase({ inputPath: backup.path });
      const restoredSchools = await School.countDocuments({ _id: school._id });
      const user = await User.findOne({ schoolId: school._id }).select('+passwordHash');
      if (restoredSchools !== 1 || user?.passwordHash !== 'restore-check-hash')
        throw new Error('Restore verification failed.');
      return { verified: true, restoredSchools };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
}

async function verifyFile(inputPath) {
  const { restoreDatabase } = await import('./restore-database.js');
  return restoreDatabase({ inputPath, dryRun: true });
}

if (isCliEntrypoint(import.meta.url)) {
  const runner = hasFlag('--self-test')
    ? selfTest()
    : verifyFile(argValue('--file'));
  runner
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
