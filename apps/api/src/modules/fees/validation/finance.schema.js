import { CURRENCY_VALUES } from '@ssms/shared';
import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a valid MongoDB ObjectId.');
const money = z.coerce.number().min(0);

export const feeStructureSchema = z.object({
  academicYearId: objectId,
  termId: objectId.optional(),
  classLevelId: objectId,
  name: z.string().trim().min(1).max(160),
  currency: z.enum(CURRENCY_VALUES).default('SSP'),
  effectiveFrom: z.coerce.date(),
  effectiveTo: z.coerce.date().optional(),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        category: z.enum([
          'tuition',
          'registration',
          'examination',
          'pta',
          'laboratory',
          'library',
          'boarding',
          'transport',
          'custom',
        ]),
        amount: money,
        optional: z.boolean().default(false),
        chargeType: z.enum(['one_time', 'recurring']).default('one_time'),
      }),
    )
    .min(1),
});

export const feeStructureUpdateSchema = feeStructureSchema.partial();

export const assignFeesSchema = z.object({
  feeStructureId: objectId,
  studentIds: z.array(objectId).min(1).optional(),
});

export const chargeSchema = z.object({
  studentId: objectId,
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  description: z.string().trim().min(1).max(240),
  amount: money.gt(0),
  category: z.string().trim().max(80).default('custom'),
});

export const paymentSchema = z.object({
  studentId: objectId,
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  amount: money.gt(0),
  method: z.enum(['cash', 'bank', 'mobile_money', 'scholarship', 'adjustment']),
  reference: z.string().trim().max(160).optional(),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  paidAt: z.coerce.date().optional(),
});

export const discountSchema = z.object({
  studentId: objectId,
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  discountType: z.enum(['percentage', 'fixed']),
  value: money.gt(0),
  reason: z.enum(['staff_child', 'scholarship', 'special_approval']),
  approvalReference: z.string().trim().min(1).max(160),
  description: z.string().trim().max(240).optional(),
});

export const waiverSchema = z.object({
  studentId: objectId,
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  waiverType: z.enum(['partial', 'full']),
  amount: money.optional(),
  reason: z.string().trim().min(3).max(240),
  approvalReference: z.string().trim().min(1).max(160),
});

export const adjustmentSchema = z.object({
  studentId: objectId,
  academicYearId: objectId.optional(),
  termId: objectId.optional(),
  direction: z.enum(['debit', 'credit']),
  amount: money.gt(0),
  reason: z.string().trim().min(3).max(240),
});

export const reportQuerySchema = z.object({
  date: z.string().trim().optional(),
  termId: objectId.optional(),
  studentId: objectId.optional(),
});
