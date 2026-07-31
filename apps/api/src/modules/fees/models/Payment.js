import { CURRENCY_VALUES } from '@ssms/shared';
import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentFeeAccount',
      required: true,
      index: true,
    },
    receiptId: { type: mongoose.Schema.Types.ObjectId, ref: 'Receipt' },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', index: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: CURRENCY_VALUES, default: 'SSP' },
    method: {
      type: String,
      required: true,
      enum: ['cash', 'bank', 'mobile_money', 'scholarship', 'adjustment'],
    },
    reference: { type: String, trim: true },
    idempotencyKey: { type: String, trim: true },
    paidAt: { type: Date, required: true, default: Date.now, index: true },
    status: { type: String, enum: ['posted'], default: 'posted', immutable: true },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

paymentSchema.index({ schoolId: 1, paidAt: 1 });
paymentSchema.index(
  { schoolId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $exists: true, $type: 'string' } } },
);

export const Payment = mongoose.model('Payment', paymentSchema);
