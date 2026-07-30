import mongoose from 'mongoose';

const componentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    weight: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    order: { type: Number, required: true },
  },
  { _id: false },
);

const assessmentConfigurationSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', index: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', index: true },
    classLevelId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassLevel', index: true },
    name: { type: String, required: true, trim: true },
    components: { type: [componentSchema], required: true },
    totalWeight: { type: Number, required: true, default: 100 },
    status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft', index: true },
    isDefault: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

assessmentConfigurationSchema.index({
  schoolId: 1,
  academicYearId: 1,
  termId: 1,
  classLevelId: 1,
  isDefault: 1,
});
assessmentConfigurationSchema.index({ schoolId: 1, status: 1 });

export const AssessmentConfiguration = mongoose.model(
  'AssessmentConfiguration',
  assessmentConfigurationSchema,
);
