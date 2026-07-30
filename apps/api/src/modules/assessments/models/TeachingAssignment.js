import mongoose from 'mongoose';

const teachingAssignmentSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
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
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true, index: true },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true,
    },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

teachingAssignmentSchema.index(
  {
    schoolId: 1,
    teacherId: 1,
    academicYearId: 1,
    termId: 1,
    classLevelId: 1,
    streamId: 1,
    subjectId: 1,
  },
  { unique: true },
);

export const TeachingAssignment = mongoose.model('TeachingAssignment', teachingAssignmentSchema);
