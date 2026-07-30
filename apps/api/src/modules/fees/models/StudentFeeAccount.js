import { CURRENCY_VALUES } from '@ssms/shared';
import mongoose from 'mongoose';

const studentFeeAccountSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    currency: { type: String, enum: CURRENCY_VALUES, default: 'SSP' },
    openingBalance: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

studentFeeAccountSchema.index({ schoolId: 1, studentId: 1 }, { unique: true });

export const StudentFeeAccount = mongoose.model('StudentFeeAccount', studentFeeAccountSchema);
