import mongoose from 'mongoose';

const feeLedgerEntrySchema = new mongoose.Schema(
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
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', index: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', index: true },
    entryDate: { type: Date, required: true, default: Date.now, index: true },
    type: {
      type: String,
      required: true,
      enum: ['opening_balance', 'charge', 'payment', 'discount', 'waiver', 'adjustment'],
      index: true,
    },
    description: { type: String, required: true, trim: true },
    debit: { type: Number, default: 0, min: 0 },
    credit: { type: Number, default: 0, min: 0 },
    referenceType: { type: String, trim: true },
    referenceId: { type: mongoose.Schema.Types.ObjectId },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

feeLedgerEntrySchema.index({ schoolId: 1, studentId: 1, entryDate: 1 });
feeLedgerEntrySchema.index({ schoolId: 1, termId: 1, type: 1 });

export const FeeLedgerEntry = mongoose.model('FeeLedgerEntry', feeLedgerEntrySchema);
