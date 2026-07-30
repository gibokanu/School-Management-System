import mongoose from 'mongoose';

const correctionSchema = new mongoose.Schema(
  {
    fromStatus: { type: String, required: true },
    toStatus: { type: String, required: true },
    reason: { type: String, required: true, trim: true },
    correctedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    correctedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const attendanceRecordSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    classLevelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassLevel',
      required: true,
      index: true,
    },
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', index: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', index: true },
    attendanceDate: { type: Date, required: true, index: true },
    status: {
      type: String,
      required: true,
      enum: ['present', 'absent', 'late', 'excused', 'sick'],
      index: true,
    },
    note: { type: String, trim: true },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    correctedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    correctedAt: { type: Date },
    correctionReason: { type: String, trim: true },
    corrections: [correctionSchema],
  },
  { timestamps: true },
);

attendanceRecordSchema.index({ schoolId: 1, studentId: 1, attendanceDate: 1 }, { unique: true });
attendanceRecordSchema.index({ schoolId: 1, attendanceDate: 1, classLevelId: 1, streamId: 1 });
attendanceRecordSchema.index({ schoolId: 1, termId: 1, studentId: 1 });

export const AttendanceRecord = mongoose.model('AttendanceRecord', attendanceRecordSchema);
