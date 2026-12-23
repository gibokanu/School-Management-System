import { withTestDatabase } from '../test/test-postgres.js';
import { isCliEntrypoint } from './script-entrypoint.js';

export async function verifyDemoSeed() {
  return withTestDatabase(async () => {
    const { Payment } = await import('../modules/fees/models/Payment.js');
    const { ReportCard } = await import('../modules/reports/models/ReportCard.js');
    const { Student } = await import('../modules/people/models/Student.js');
    const { seedDemoData } = await import('./seed-demo-data.js');
    // Seeding twice proves the reset step replaces the school cleanly.
    await seedDemoData();
    const result = await seedDemoData();
    const [students, payments, reportCards] = await Promise.all([
      Student.countDocuments({}),
      Payment.countDocuments({}),
      ReportCard.countDocuments({}),
    ]);
    if (students !== 8 || payments !== 8 || reportCards !== 2) {
      throw new Error('Demo seed verification failed.');
    }
    return { verified: true, ...result };
  });
}

if (isCliEntrypoint(import.meta.url)) {
  verifyDemoSeed()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
