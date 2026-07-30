import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid MongoDB ObjectId.');

export const teachingAssignmentSchema = z.object({
  teacherId: objectId,
  academicYearId: objectId,
  termId: objectId.optional(),
  classLevelId: objectId,
  streamId: objectId,
  subjectId: objectId,
});

export const assessmentDefinitionSchema = z.object({
  academicYearId: objectId,
  termId: objectId,
  classLevelId: objectId,
  streamId: objectId,
  subjectId: objectId,
  assessmentConfigurationId: objectId,
  gradingScaleId: objectId,
  name: z.string().trim().min(1).max(160),
  maxScore: z.coerce.number().positive().default(100),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
});

export const assessmentDefinitionUpdateSchema = assessmentDefinitionSchema.partial();

const markComponentSchema = z.object({
  code: z.string().trim().min(1).max(24),
  rawScore: z.coerce.number().min(0).optional(),
  status: z.enum(['scored', 'missing', 'absent', 'exempt']).default('scored'),
  note: z.string().trim().max(240).optional(),
});

export const bulkMarksSchema = z.object({
  assessmentDefinitionId: objectId,
  status: z.enum(['draft', 'submitted']).default('draft'),
  marks: z
    .array(
      z.object({
        studentId: objectId,
        components: z.array(markComponentSchema).min(1),
      }),
    )
    .min(1),
});

export const submitMarksSchema = z.object({
  assessmentDefinitionId: objectId,
  studentIds: z.array(objectId).min(1).optional(),
});

export const correctionSchema = z.object({
  components: z.array(markComponentSchema).min(1),
  reason: z.string().trim().min(3).max(500),
});

export const marksQuerySchema = z.object({
  assessmentDefinitionId: objectId.optional(),
  subjectId: objectId.optional(),
  classLevelId: objectId.optional(),
  streamId: objectId.optional(),
  status: z.enum(['draft', 'submitted']).optional(),
});
