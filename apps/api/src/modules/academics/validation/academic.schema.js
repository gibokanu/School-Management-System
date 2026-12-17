import { SECONDARY_CLASS_LEVEL_NAMES } from '@ssms/shared';
import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const dateString = z.coerce.date();

export const academicYearSchema = z.object({
  name: z.string().trim().min(2).max(80),
  startDate: dateString,
  endDate: dateString,
});

export const termSchema = z.object({
  academicYearId: objectId,
  name: z.string().trim().min(2).max(80),
  order: z.coerce.number().int().min(1).max(4),
  startDate: dateString,
  endDate: dateString,
  reopeningDate: dateString.optional(),
});

export const classLevelSchema = z.object({
  name: z.enum(SECONDARY_CLASS_LEVEL_NAMES),
  code: z.string().trim().min(2).max(12),
  order: z.coerce.number().int().min(1).max(SECONDARY_CLASS_LEVEL_NAMES.length),
});

export const streamSchema = z.object({
  classLevelId: objectId,
  name: z.string().trim().min(1).max(60),
  code: z.string().trim().min(1).max(12),
  capacity: z.coerce.number().int().positive().optional(),
});

export const subjectSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(120),
  isCore: z.boolean().default(true),
  applicableClassLevelIds: z.array(objectId).min(1),
});

export const gradingScaleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(240).optional(),
  passMark: z.coerce.number().min(0).max(100),
  isDefault: z.boolean().default(false),
  bands: z
    .array(
      z.object({
        min: z.coerce.number().min(0).max(100),
        max: z.coerce.number().min(0).max(100),
        grade: z.string().trim().min(1).max(8),
        remark: z.string().trim().min(1).max(80),
        points: z.coerce.number().optional(),
      }),
    )
    .min(1),
});

export const assessmentConfigurationSchema = z.object({
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  classLevelId: objectId.optional(),
  name: z.string().trim().min(2).max(100),
  isDefault: z.boolean().default(false),
  components: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(80),
        code: z.string().trim().min(1).max(16),
        weight: z.coerce.number().positive(),
        maxScore: z.coerce.number().positive(),
        order: z.coerce.number().int().positive(),
      }),
    )
    .min(1),
});

export const patchSchemas = {
  academicYear: academicYearSchema.partial(),
  term: termSchema.partial(),
  classLevel: classLevelSchema.partial(),
  stream: streamSchema.partial(),
  subject: subjectSchema.partial(),
  gradingScale: gradingScaleSchema.partial(),
  assessmentConfiguration: assessmentConfigurationSchema.partial(),
};
