import { ROLES, SCHOOL_PROFILE, getCapabilitiesForRole } from '@ssms/shared';
import { z } from 'zod';

import { connectMongo, disconnectMongo } from '../db/mongoose.js';
import { School } from '../models/School.js';
import { User } from '../models/User.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../services/audit.service.js';
import { normalizeEmail } from '../services/user.service.js';
import { assertStrongPassword, hashPassword } from '../utils/password.js';
import { isCliEntrypoint } from './script-entrypoint.js';

const bootstrapSchema = z.object({
  BOOTSTRAP_SCHOOL_NAME: z.string().min(2),
  BOOTSTRAP_SCHOOL_CODE: z.string().min(2),
  BOOTSTRAP_ADMIN_NAME: z.string().min(2),
  BOOTSTRAP_ADMIN_EMAIL: z.string().email(),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().min(1),
});

export async function seedSuperAdmin(source = process.env) {
  const values = bootstrapSchema.parse(source);
  assertStrongPassword(values.BOOTSTRAP_ADMIN_PASSWORD);

  const code = values.BOOTSTRAP_SCHOOL_CODE.trim().toUpperCase();
  const isTargetSchool = code === SCHOOL_PROFILE.code;
  const school = await School.findOneAndUpdate(
    { normalizedCode: code },
    {
      $setOnInsert: {
        name: values.BOOTSTRAP_SCHOOL_NAME,
        code,
        normalizedCode: code,
        ...(isTargetSchool
          ? {
              phone: SCHOOL_PROFILE.phone,
              email: SCHOOL_PROFILE.email,
              currency: SCHOOL_PROFILE.currency,
              defaultCurrency: SCHOOL_PROFILE.currency,
              location: { ...SCHOOL_PROFILE.location },
              receiptSettings: {
                receiptPrefix: SCHOOL_PROFILE.code,
                receiptPattern: '{SCHOOL_CODE}-{YEAR}-{TERM}-{SEQUENCE}',
              },
              reportCardSettings: {
                footerText: `${SCHOOL_PROFILE.name}, ${SCHOOL_PROFILE.addressLine}. ${SCHOOL_PROFILE.motto}.`,
                signatureLabels: ['Class teacher', 'Principal'],
              },
            }
          : {}),
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const normalizedEmail = normalizeEmail(values.BOOTSTRAP_ADMIN_EMAIL);
  let admin = await User.findOne({ normalizedEmail });
  let created = false;
  if (!admin) {
    admin = await User.create({
      schoolId: school._id,
      fullName: values.BOOTSTRAP_ADMIN_NAME,
      email: normalizedEmail,
      role: ROLES.SUPER_ADMIN,
      capabilities: getCapabilitiesForRole(ROLES.SUPER_ADMIN),
      passwordHash: await hashPassword(values.BOOTSTRAP_ADMIN_PASSWORD),
      mustChangePassword: true,
    });
    created = true;
    await recordAuditEvent({
      schoolId: school._id,
      actorId: admin._id,
      action: AUDIT_ACTIONS.BOOTSTRAP_ADMIN_CREATED,
      entityType: 'User',
      entityId: admin._id,
      after: { email: admin.email, role: admin.role, schoolCode: school.code },
    });
  }

  return { schoolCode: school.code, adminEmail: admin.email, created };
}

if (isCliEntrypoint(import.meta.url)) {
  try {
    await connectMongo();
    const result = await seedSuperAdmin();
    console.log(
      `Bootstrap complete. schoolCode=${result.schoolCode} adminEmail=${result.adminEmail} created=${result.created}`,
    );
    console.log('Remove BOOTSTRAP_* environment variables after confirming administrator access.');
  } finally {
    await disconnectMongo();
  }
}
