import mongoose from 'mongoose';

const gradingBandSchema = new mongoose.Schema(
  {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
    grade: { type: String, required: true, trim: true },
    remark: { type: String, required: true, trim: true },
    points: { type: Number },
  },
  { _id: false },
);

const gradingScaleSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    passMark: { type: Number, required: true },
    bands: { type: [gradingBandSchema], required: true },
    status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft', index: true },
    isDefault: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

gradingScaleSchema.index(
  { schoolId: 1, isDefault: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } },
);
gradingScaleSchema.index({ schoolId: 1, status: 1 });

export const GradingScale = mongoose.model('GradingScale', gradingScaleSchema);
