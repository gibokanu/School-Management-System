import { SCHOOL_HOUSE_NAMES } from '@ssms/shared';
import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid record id.');
const optionalText = z.string().trim().max(160).optional();
const phone = z.string().trim().min(7).max(32);

const addressSchema = z
  .object({
    state: optionalText,
    county: optionalText,
    payam: optionalText,
    boma: optionalText,
    landmark: z.string().trim().max(240).optional(),
  })
  .optional();

export const guardianCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  middleName: optionalText,
  lastName: z.string().trim().min(1).max(80),
  relationship: z.enum(['father', 'mother', 'guardian', 'relative', 'sponsor', 'other']),
  phone,
  alternatePhone: phone.optional(),
  email: z.string().trim().email().optional(),
  occupation: optionalText,
  address: addressSchema,
});

export const guardianUpdateSchema = guardianCreateSchema.partial().extend({
  status: z.enum(['active', 'archived']).optional(),
});

export const studentAdmissionSchema = z.object({
  admissionNumber: z.string().trim().min(1).max(40),
  firstName: z.string().trim().min(1).max(80),
  middleName: optionalText,
  lastName: z.string().trim().min(1).max(80),
  gender: z.enum(['female', 'male']),
  dateOfBirth: z.coerce.date(),
  classLevelId: objectId,
  streamId: objectId,
  house: z.enum(SCHOOL_HOUSE_NAMES).optional(),
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  guardianIds: z.array(objectId).default([]),
  guardians: z.array(guardianCreateSchema).default([]),
  admissionDate: z.coerce.date().optional(),
  previousSchool: optionalText,
  religion: optionalText,
  nationality: optionalText,
  address: addressSchema,
  medicalNotes: z.string().trim().max(1000).optional(),
  photoUrl: z.string().trim().url().optional(),
});

export const studentUpdateSchema = studentAdmissionSchema
  .omit({ guardians: true })
  .partial()
  .extend({
    status: z
      .enum(['active', 'pending', 'withdrawn', 'transferred', 'graduated', 'archived'])
      .optional(),
  });
