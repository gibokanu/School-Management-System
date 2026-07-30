import mongoose from 'mongoose';

const reportCardSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentResultId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentResult',
      required: true,
      unique: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    generatedAt: { type: Date, required: true, default: Date.now },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

reportCardSchema.index({ schoolId: 1, generatedAt: 1 });

export const ReportCard = mongoose.model('ReportCard', reportCardSchema);
