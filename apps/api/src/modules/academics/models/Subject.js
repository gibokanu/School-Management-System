import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    isCore: { type: Boolean, default: true },
    applicableClassLevelIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ClassLevel' }],
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

subjectSchema.pre('validate', function normalize(next) {
  if (this.code) this.code = this.code.trim().toUpperCase();
  next();
});

subjectSchema.index({ schoolId: 1, code: 1 }, { unique: true });
subjectSchema.index({ schoolId: 1, status: 1 });

export const Subject = mongoose.model('Subject', subjectSchema);
