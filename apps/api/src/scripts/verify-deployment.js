import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { createApp } from '../app.js';
import { isCliEntrypoint } from './script-entrypoint.js';

export async function verifyDeployment() {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const app = createApp();
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  try {
    const [health, readiness] = await Promise.all([
      fetch(`${baseUrl}/health`).then((response) => response.json()),
      fetch(`${baseUrl}/readiness`).then((response) => response.json()),
    ]);
    if (health.data.status !== 'ok') throw new Error('Health endpoint did not return ok.');
    if (readiness.data.status !== 'ready')
      throw new Error('Readiness endpoint did not return ready.');
    if (!readiness.data.checks.mongo) throw new Error('Mongo readiness check failed.');
    return { verified: true, health: health.data.status, readiness: readiness.data.status };
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
}

if (isCliEntrypoint(import.meta.url)) {
  verifyDeployment()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
