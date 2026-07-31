import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { Payment } from '../modules/fees/models/Payment.js';
import { ReportCard } from '../modules/reports/models/ReportCard.js';
import { Student } from '../modules/people/models/Student.js';
import { seedDemoData } from './seed-demo-data.js';
import { isCliEntrypoint } from './script-entrypoint.js';

export async function verifyDemoSeed() {
  const mongo = await MongoMemoryServer.create();
  const originalUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = mongo.getUri();
  await mongoose.connect(process.env.MONGODB_URI);
  const result = await seedDemoData();
  const [students, payments, reportCards] = await Promise.all([
    Student.countDocuments({}),
    Payment.countDocuments({}),
    ReportCard.countDocuments({}),
  ]);
  await mongoose.disconnect();
  await mongo.stop();
  if (originalUri) process.env.MONGODB_URI = originalUri;
  if (students < 8 || payments < 8 || reportCards < 2) {
    throw new Error('Demo seed verification failed.');
  }
  return { verified: true, ...result };
}

if (isCliEntrypoint(import.meta.url)) {
  verifyDemoSeed()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
