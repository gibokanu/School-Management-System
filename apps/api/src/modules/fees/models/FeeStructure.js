import { CURRENCY_VALUES } from '@ssms/shared';
import mongoose from 'mongoose';

const feeItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: [
        'tuition',
        'registration',
        'examination',
        'pta',
        'laboratory',
        'library',
        'boarding',
        'transport',
        'custom',
      ],
    },
    amount: { type: Number, required: true, min: 0 },
    optional: { type: Boolean, default: false },
    chargeType: { type: String, enum: ['one_time', 'recurring'], default: 'one_time' },
  },
  { _id: true },
);

const feeStructureSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
      index: true,
    },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', index: true },
    classLevelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassLevel',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    currency: { type: String, enum: CURRENCY_VALUES, default: 'SLE' },
    effectiveFrom: { type: Date, required: true },
    effectiveTo: { type: Date },
    items: { type: [feeItemSchema], default: [] },
    status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

feeStructureSchema.index(
  { schoolId: 1, academicYearId: 1, termId: 1, classLevelId: 1, name: 1 },
  { unique: true },
);
feeStructureSchema.index({ schoolId: 1, status: 1, effectiveFrom: 1 });

export const FeeStructure = mongoose.model('FeeStructure', feeStructureSchema);
