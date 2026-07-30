import mongoose from 'mongoose';

const enrollmentRecordSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term' },
    classLevelId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassLevel', required: true },
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true },
    sourceResultId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentResult' },
    decision: {
      type: String,
      enum: ['promote', 'repeat', 'conditional', 'graduate'],
      required: true,
    },
    status: { type: String, enum: ['active', 'historical'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

enrollmentRecordSchema.index({ schoolId: 1, studentId: 1, academicYearId: 1, termId: 1 });

export const EnrollmentRecord = mongoose.model('EnrollmentRecord', enrollmentRecordSchema);
