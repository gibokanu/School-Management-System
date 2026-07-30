import mongoose from 'mongoose';

const backupRecordSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    type: { type: String, enum: ['database', 'configuration'], default: 'database' },
    status: {
      type: String,
      enum: ['queued', 'completed', 'failed', 'restore_placeholder'],
      default: 'queued',
      index: true,
    },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedAt: { type: Date, default: Date.now, required: true, index: true },
    completedAt: { type: Date },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

backupRecordSchema.index({ schoolId: 1, requestedAt: -1 });

export const BackupRecord = mongoose.model('BackupRecord', backupRecordSchema);
