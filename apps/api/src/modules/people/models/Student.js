import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    admissionNumber: { type: String, required: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    middleName: { type: String, trim: true },
    lastName: { type: String, required: true, trim: true },
    gender: { type: String, required: true, enum: ['female', 'male'] },
    dateOfBirth: { type: Date, required: true },
    classLevelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassLevel',
      required: true,
      index: true,
    },
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', index: true },
    termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term', index: true },
    guardianIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Guardian', required: true }],
    status: {
      type: String,
      enum: ['active', 'pending', 'withdrawn', 'transferred', 'graduated', 'archived'],
      default: 'active',
      index: true,
    },
    admissionDate: { type: Date, required: true, default: Date.now },
    previousSchool: { type: String, trim: true },
    religion: { type: String, trim: true },
    nationality: { type: String, trim: true, default: 'South Sudanese' },
    address: {
      state: { type: String, trim: true },
      county: { type: String, trim: true },
      payam: { type: String, trim: true },
      boma: { type: String, trim: true },
      landmark: { type: String, trim: true },
    },
    medicalNotes: { type: String, trim: true },
    photoUrl: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

studentSchema.index({ schoolId: 1, admissionNumber: 1 }, { unique: true });
studentSchema.index({ schoolId: 1, lastName: 1, firstName: 1 });
studentSchema.index({ schoolId: 1, classLevelId: 1, streamId: 1, status: 1 });

export const Student = mongoose.model('Student', studentSchema);
