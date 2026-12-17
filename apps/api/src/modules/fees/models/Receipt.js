import { CURRENCY_VALUES } from '@ssms/shared';
import mongoose from 'mongoose';

const receiptSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
      unique: true,
    },
    receiptNumber: { type: String, required: true, trim: true, uppercase: true },
    sequence: { type: Number, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: CURRENCY_VALUES, default: 'SLE' },
    issuedAt: { type: Date, required: true, default: Date.now },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

receiptSchema.index({ schoolId: 1, receiptNumber: 1 }, { unique: true });
receiptSchema.index({ schoolId: 1, issuedAt: 1 });

export const Receipt = mongoose.model('Receipt', receiptSchema);
