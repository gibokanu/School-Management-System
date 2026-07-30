import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid MongoDB ObjectId.');

export const processResultsSchema = z.object({
  academicYearId: objectId,
  termId: objectId,
  classLevelId: objectId,
  streamId: objectId,
  rankingEnabled: z.boolean().default(true),
  gpaEnabled: z.boolean().default(false),
  passMark: z.coerce.number().min(0).max(100).default(50),
});

export const workflowSchema = z.object({
  comment: z.string().trim().max(500).optional(),
});

export const reportCardSchema = z.object({
  teacherComment: z.string().trim().max(800).optional(),
  headteacherComment: z.string().trim().max(800).optional(),
});

export const promotionSchema = z.object({
  studentResultIds: z.array(objectId).min(1),
  toAcademicYearId: objectId.optional(),
  toClassLevelId: objectId.optional(),
  reason: z.string().trim().max(500).optional(),
});

export const resultQuerySchema = z.object({
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  classLevelId: objectId.optional(),
  streamId: objectId.optional(),
  status: z.enum(['draft', 'submitted', 'reviewed', 'approved', 'released', 'amended']).optional(),
});
