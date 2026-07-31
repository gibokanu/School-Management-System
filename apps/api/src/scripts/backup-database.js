import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import mongoose from 'mongoose';

import { env } from '../config/env.js';
import { connectMongo, disconnectMongo } from '../db/mongoose.js';
import { logger } from '../utils/logger.js';
import { registeredModelNames } from './model-registry.js';
import { isCliEntrypoint } from './script-entrypoint.js';

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

export async function backupDatabase({ outputPath } = {}) {
  await connectMongo();
  const collections = {};
  for (const modelName of registeredModelNames) {
    const model = mongoose.model(modelName);
    collections[model.collection.name] = await model.collection.find({}).toArray();
  }
  const backup = {
    metadata: {
      app: 'Secondary School Management System',
      releaseVersion: env.RELEASE_VERSION,
      createdAt: new Date().toISOString(),
      sourceDatabase: mongoose.connection.name,
      collectionCount: Object.keys(collections).length,
    },
    collections,
  };
  const target =
    outputPath ??
    resolve(env.BACKUP_DIR, `ssms-backup-${new Date().toISOString().replaceAll(':', '-')}.json`);
  await mkdir(resolve(target, '..'), { recursive: true });
  await writeFile(target, JSON.stringify(backup, null, 2));
  return {
    path: target,
    metadata: backup.metadata,
    documents: Object.values(collections).reduce((total, rows) => total + rows.length, 0),
  };
}

if (isCliEntrypoint(import.meta.url)) {
  backupDatabase({ outputPath: argValue('--out') })
    .then((result) => {
      logger.info('backup_completed', result);
      console.log(JSON.stringify(result, null, 2));
    })
    .finally(disconnectMongo)
    .catch((error) => {
      logger.error('backup_failed', { message: error.message });
      process.exitCode = 1;
    });
}
