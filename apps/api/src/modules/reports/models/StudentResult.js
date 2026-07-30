import mongoose from 'mongoose';

const workflowSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    at: { type: Date, required: true, default: Date.now },
    comment: { type: String, trim: true },
  },
  { _id: false },
);

const subjectResultSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    subjectName: { type: String, required: true },
    markRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'MarkRecord', required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    componentMarks: { type: [mongoose.Schema.Types.Mixed], default: [] },
    finalMark: { type: Number, required: true },
    grade: { type: String, required: true },
    remark: { type: String, required: true },
    points: { type: Number },
    gradingScaleSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    assessmentConfigurationSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false },
);

const studentResultSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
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
    subjects: { type: [subjectResultSchema], default: [] },
    total: { type: Number, required: true, default: 0 },
    average: { type: Number, required: true, default: 0 },
    gpa: { type: Number },
    position: { type: Number },
    passStatus: { type: String, enum: ['pass', 'fail'], required: true },
    promotionEligibility: {
      type: String,
      enum: ['promote', 'repeat', 'conditional', 'graduate'],
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'reviewed', 'approved', 'released', 'amended'],
      default: 'draft',
      index: true,
    },
    teacherComment: { type: String, trim: true },
    headteacherComment: { type: String, trim: true },
    workflowHistory: { type: [workflowSchema], default: [] },
    releasedAt: { type: Date },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

studentResultSchema.index(
  { schoolId: 1, studentId: 1, academicYearId: 1, termId: 1 },
  { unique: true },
);
studentResultSchema.index({ schoolId: 1, classLevelId: 1, streamId: 1, termId: 1, status: 1 });

export const StudentResult = mongoose.model('StudentResult', studentResultSchema);
