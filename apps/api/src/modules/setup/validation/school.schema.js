import { CURRENCY_VALUES, SECONDARY_CLASS_LEVEL_NAMES } from '@ssms/shared';
import { z } from 'zod';

const optionalUrl = z.string().url().optional().or(z.literal(''));

export const receiptSettingsSchema = z.object({
  receiptPrefix: z
    .string()
    .trim()
    .min(1)
    .max(12)
    .regex(/^[A-Z0-9_-]+$/)
    .optional(),
  receiptPattern: z
    .string()
    .trim()
    .min(6)
    .regex(/^[A-Z0-9_{}\-\s]+$/i, 'Receipt pattern contains unsupported characters.')
    .optional(),
  sequencePadding: z.coerce.number().int().min(3).max(10).optional(),
  resetPolicy: z.enum(['never', 'yearly', 'termly']).optional(),
  nextSequence: z.coerce.number().int().min(1).optional(),
  includeSchoolCode: z.boolean().optional(),
  includeAcademicYear: z.boolean().optional(),
  includeTerm: z.boolean().optional(),
});

export const reportCardSettingsSchema = z.object({
  showSchoolLogo: z.boolean().optional(),
  showSchoolStamp: z.boolean().optional(),
  showAttendance: z.boolean().optional(),
  showPosition: z.boolean().optional(),
  showFeeNote: z.boolean().optional(),
  showClassTeacherComment: z.boolean().optional(),
  showHeadteacherComment: z.boolean().optional(),
  showPromotionDecision: z.boolean().optional(),
  footerText: z.string().trim().max(240).optional(),
  signatureLabels: z.array(z.string().trim().min(1).max(60)).max(4).optional(),
});

export const schoolUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  code: z.string().trim().min(2).max(24).optional(),
  logoUrl: optionalUrl,
  stampUrl: optionalUrl,
  currency: z.enum(CURRENCY_VALUES).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().email().optional().or(z.literal('')),
  location: z
    .object({
      state: z.string().trim().max(80).optional(),
      county: z.string().trim().max(80).optional(),
      payam: z.string().trim().max(80).optional(),
      boma: z.string().trim().max(80).optional(),
      landmark: z.string().trim().max(160).optional(),
    })
    .optional(),
  receiptPrefix: z.string().trim().min(1).max(12).optional(),
  receiptSettings: receiptSettingsSchema.optional(),
  reportCardSettings: reportCardSettingsSchema.optional(),
  gradingSettings: z.record(z.unknown()).optional(),
  academicSettings: z
    .object({
      supportedClassLevels: z
        .array(z.enum(SECONDARY_CLASS_LEVEL_NAMES))
        .optional(),
      numberOfTerms: z.coerce.number().int().min(1).max(4).optional(),
      termNames: z.array(z.string().trim().min(1).max(40)).min(1).max(4).optional(),
    })
    .optional(),
});
