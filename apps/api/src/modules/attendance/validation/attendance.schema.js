import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid MongoDB ObjectId.');
const status = z.enum(['present', 'absent', 'late', 'excused', 'sick']);

export const attendanceListSchema = z.object({
  date: z.string().trim().min(1).optional(),
  classLevelId: objectId.optional(),
  streamId: objectId.optional(),
  studentId: objectId.optional(),
});

export const bulkAttendanceSchema = z.object({
  attendanceDate: z.coerce.date(),
  classLevelId: objectId,
  streamId: objectId,
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  records: z
    .array(
      z.object({
        studentId: objectId,
        status,
        note: z.string().trim().max(500).optional(),
      }),
    )
    .min(1),
});

export const correctionSchema = z.object({
  status,
  reason: z.string().trim().min(3).max(500),
});

export const summarySchema = z.object({
  date: z.string().trim().min(1).optional(),
  termId: objectId.optional(),
  classLevelId: objectId.optional(),
  streamId: objectId.optional(),
});
