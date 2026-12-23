import { startTestPostgres } from './test-postgres.js';

export default async function setup(project) {
  const postgres = await startTestPostgres();
  project.provide('postgresAdminUrl', postgres.adminUrl);
  return postgres.stop;
}
