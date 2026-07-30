import mongoose from 'mongoose';

const promotionRecordSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    studentResultId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentResult', required: true },
    fromAcademicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
    },
    toAcademicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear' },
    fromClassLevelId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassLevel', required: true },
    toClassLevelId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassLevel' },
    streamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true },
    decision: {
      type: String,
      enum: ['promote', 'repeat', 'conditional', 'graduate'],
      required: true,
    },
    reason: { type: String, trim: true },
    executedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

promotionRecordSchema.index({ schoolId: 1, studentId: 1, studentResultId: 1 }, { unique: true });

export const PromotionRecord = mongoose.model('PromotionRecord', promotionRecordSchema);
