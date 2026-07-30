import mongoose from 'mongoose';

const assessmentDefinitionSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
      index: true,
    },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', required: true, index: true },
    classLevelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassLevel',
      required: true,
      index: true,
    },
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true, index: true },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true,
    },
    assessmentConfigurationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AssessmentConfiguration',
      required: true,
    },
    gradingScaleId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradingScale', required: true },
    name: { type: String, required: true, trim: true },
    maxScore: { type: Number, required: true, default: 100 },
    status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

assessmentDefinitionSchema.index(
  { schoolId: 1, academicYearId: 1, termId: 1, classLevelId: 1, subjectId: 1, name: 1 },
  { unique: true },
);

export const AssessmentDefinition = mongoose.model(
  'AssessmentDefinition',
  assessmentDefinitionSchema,
);
