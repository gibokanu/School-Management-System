import mongoose from 'mongoose';

const termSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reopeningDate: { type: Date },
    status: {
      type: String,
      enum: ['planned', 'active', 'closed', 'archived'],
      default: 'planned',
      index: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

termSchema.index({ schoolId: 1, academicYearId: 1, name: 1 }, { unique: true });
termSchema.index({ schoolId: 1, academicYearId: 1, order: 1 }, { unique: true });
termSchema.index(
  { schoolId: 1, academicYearId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } },
);

export const Term = mongoose.model('Term', termSchema);
