import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid MongoDB ObjectId.');

export const reportTypeSchema = z.enum([
  'student-enrollment',
  'attendance',
  'finance',
  'academic-performance',
  'promotion',
  'audit',
]);

export const formatSchema = z.enum(['csv', 'excel']);

export const platformFilterSchema = z.object({
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  classLevelId: objectId.optional(),
  streamId: objectId.optional(),
  subjectId: objectId.optional(),
  status: z.string().trim().max(80).optional(),
  action: z.string().trim().max(120).optional(),
  actorId: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z.string().trim().max(80).default('createdAt'),
  sortDirection: z.enum(['asc', 'desc']).default('desc'),
});

export const platformConfigSchema = z.object({
  featureFlags: z
    .object({
      reportingExports: z.boolean().optional(),
      maintenanceMode: z.boolean().optional(),
      gpa: z.boolean().optional(),
      ranking: z.boolean().optional(),
    })
    .optional(),
  maintenanceMode: z
    .object({
      enabled: z.boolean().optional(),
      message: z.string().trim().max(280).optional(),
      scheduledFrom: z.coerce.date().optional(),
      scheduledTo: z.coerce.date().optional(),
    })
    .optional(),
  platformSettings: z
    .object({
      backupRetentionDays: z.coerce.number().int().min(1).max(365).optional(),
      cacheTtlSeconds: z.coerce.number().int().min(0).max(3600).optional(),
      exportRowLimit: z.coerce.number().int().min(100).max(100000).optional(),
    })
    .optional(),
});

export const restorePlaceholderSchema = z.object({
  backupId: objectId.optional(),
  reason: z.string().trim().min(3).max(500),
});

export const importConfigSchema = platformConfigSchema.extend({
  reason: z.string().trim().min(3).max(500),
});

export const rolloverPreviewSchema = z.object({
  fromAcademicYearId: objectId,
  toAcademicYearId: objectId.optional(),
});
