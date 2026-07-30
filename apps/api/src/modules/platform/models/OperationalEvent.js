import mongoose from 'mongoose';

const operationalEventSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', index: true },
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info', index: true },
    category: { type: String, required: true, trim: true, index: true },
    message: { type: String, required: true, trim: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

operationalEventSchema.index({ schoolId: 1, createdAt: -1 });

export const OperationalEvent = mongoose.model('OperationalEvent', operationalEventSchema);
