import mongoose from 'mongoose';

const streamSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    classLevelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassLevel',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    capacity: { type: Number, min: 1 },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

streamSchema.pre('validate', function normalize(next) {
  if (this.code) this.code = this.code.trim().toUpperCase();
  next();
});

streamSchema.index({ schoolId: 1, classLevelId: 1, code: 1 }, { unique: true });
streamSchema.index({ schoolId: 1, classLevelId: 1, name: 1 }, { unique: true });
streamSchema.index({ schoolId: 1, status: 1 });

export const Stream = mongoose.model('Stream', streamSchema);
