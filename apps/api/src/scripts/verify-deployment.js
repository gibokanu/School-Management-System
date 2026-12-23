import { withTestDatabase } from '../test/test-postgres.js';
import { isCliEntrypoint } from './script-entrypoint.js';

export async function verifyDeployment() {
  return withTestDatabase(async () => {
    const { createApp } = await import('../app.js');
    const server = createApp().listen(0);
    const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
    try {
      const [health, readiness] = await Promise.all([
        fetch(`${baseUrl}/health`).then((response) => response.json()),
        fetch(`${baseUrl}/readiness`).then((response) => response.json()),
      ]);
      if (health.data.status !== 'ok') throw new Error('Health endpoint did not return ok.');
      if (readiness.data.status !== 'ready')
        throw new Error('Readiness endpoint did not return ready.');
      if (!readiness.data.checks.database) throw new Error('Database readiness check failed.');
      return { verified: true, health: health.data.status, readiness: readiness.data.status };
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
}

if (isCliEntrypoint(import.meta.url)) {
  verifyDeployment()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
