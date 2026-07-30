import mongoose from 'mongoose';

const academicHistorySchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', required: true },
    classLevelId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassLevel', required: true },
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true },
    studentResultId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentResult', required: true },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

academicHistorySchema.index(
  { schoolId: 1, studentId: 1, academicYearId: 1, termId: 1 },
  { unique: true },
);

export const AcademicHistory = mongoose.model('AcademicHistory', academicHistorySchema);
