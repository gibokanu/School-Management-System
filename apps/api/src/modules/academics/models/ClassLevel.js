import mongoose from 'mongoose';

const classLevelSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    order: { type: Number, required: true },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

classLevelSchema.pre('validate', function normalize(next) {
  if (this.code) this.code = this.code.trim().toUpperCase();
  next();
});

classLevelSchema.index({ schoolId: 1, code: 1 }, { unique: true });
classLevelSchema.index({ schoolId: 1, order: 1 }, { unique: true });
classLevelSchema.index({ schoolId: 1, status: 1 });

export const ClassLevel = mongoose.model('ClassLevel', classLevelSchema);
