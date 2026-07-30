import mongoose from 'mongoose';

const componentMarkSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, uppercase: true },
    rawScore: { type: Number, min: 0 },
    status: {
      type: String,
      required: true,
      enum: ['scored', 'missing', 'absent', 'exempt'],
      default: 'scored',
    },
    note: { type: String, trim: true },
  },
  { _id: false },
);

const correctionSchema = new mongoose.Schema(
  {
    correctedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    correctedAt: { type: Date, required: true, default: Date.now },
    reason: { type: String, required: true, trim: true },
    before: { type: mongoose.Schema.Types.Mixed, required: true },
    after: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false },
);

const markRecordSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    assessmentDefinitionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AssessmentDefinition',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true,
    },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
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
    components: { type: [componentMarkSchema], required: true },
    calculation: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: String, enum: ['draft', 'submitted'], default: 'draft', index: true },
    corrections: { type: [correctionSchema], default: [] },
    submittedAt: { type: Date },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

markRecordSchema.index({ schoolId: 1, assessmentDefinitionId: 1, studentId: 1 }, { unique: true });
markRecordSchema.index({ schoolId: 1, subjectId: 1, classLevelId: 1, streamId: 1, status: 1 });

export const MarkRecord = mongoose.model('MarkRecord', markRecordSchema);
