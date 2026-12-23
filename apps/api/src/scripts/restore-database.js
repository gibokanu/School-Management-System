import { readFile } from 'node:fs/promises';

import { env } from '../config/env.js';
import { getModel } from '../db/model.js';
import { connectDatabase, disconnectDatabase, prisma } from '../db/prisma.js';
import { logger } from '../utils/logger.js';
import { registeredModelNames } from './model-registry.js';
import { isCliEntrypoint } from './script-entrypoint.js';

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

export async function readBackup(path) {
  const backup = JSON.parse(await readFile(path, 'utf8'));
  if (!backup.metadata || !backup.collections) {
    throw new Error('Backup file is missing metadata or collections.');
  }
  return backup;
}

export async function restoreDatabase({ inputPath, dryRun = false } = {}) {
  if (!inputPath) throw new Error('A backup file path is required. Use --file <path>.');
  if (
    env.NODE_ENV === 'production' &&
    process.env.RESTORE_CONFIRM !== 'I_UNDERSTAND_DATA_WILL_BE_REPLACED'
  ) {
    throw new Error(
      'Production restore requires RESTORE_CONFIRM=I_UNDERSTAND_DATA_WILL_BE_REPLACED.',
    );
  }
  const backup = await readBackup(inputPath);
  const collectionNames = new Set(Object.keys(backup.collections));
  const missing = registeredModelNames
    .map((modelName) => getModel(modelName).collectionName)
    .filter((collectionName) => !collectionNames.has(collectionName));
  if (missing.length) {
    throw new Error(`Backup is missing collections: ${missing.join(', ')}`);
  }
  if (dryRun) {
    return {
      dryRun: true,
      sourceCreatedAt: backup.metadata.createdAt,
      collections: collectionNames.size,
      documents: Object.values(backup.collections).reduce((total, rows) => total + rows.length, 0),
    };
  }
  await connectDatabase();
  // One transaction: a backup that fails to load leaves the current data alone.
  await prisma.$transaction(
    registeredModelNames.flatMap((modelName) => {
      const model = getModel(modelName);
      return model.replaceAllOperations(backup.collections[model.collectionName] ?? []);
    }),
  );
  return {
    dryRun: false,
    restoredAt: new Date().toISOString(),
    collections: collectionNames.size,
  };
}

if (isCliEntrypoint(import.meta.url)) {
  restoreDatabase({ inputPath: argValue('--file'), dryRun: hasFlag('--dry-run') })
    .then((result) => {
      logger.info('restore_completed', result);
      console.log(JSON.stringify(result, null, 2));
    })
    .finally(disconnectDatabase)
    .catch((error) => {
      logger.error('restore_failed', { message: error.message });
      process.exitCode = 1;
    });
}
