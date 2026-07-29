import { CAPABILITY_VALUES, ROLE_VALUES } from '@ssms/shared';
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, sparse: true, index: true },
    phone: { type: String, trim: true, sparse: true, index: true },
    role: { type: String, enum: ROLE_VALUES, required: true, index: true },
    capabilities: [{ type: String, enum: CAPABILITY_VALUES }],
    passwordHash: { type: String, required: true, select: false },
    status: { type: String, enum: ['active', 'disabled', 'archived'], default: 'active', index: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

userSchema.index({ schoolId: 1, role: 1, status: 1 });

export const User = mongoose.model('User', userSchema);
