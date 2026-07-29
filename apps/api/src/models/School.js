import { CURRENCY_VALUES } from '@ssms/shared';
import mongoose from 'mongoose';

const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    defaultCurrency: { type: String, enum: CURRENCY_VALUES, default: 'SSP' },
    status: { type: String, enum: ['active', 'disabled', 'archived'], default: 'active', index: true },
  },
  { timestamps: true },
);

export const School = mongoose.model('School', schoolSchema);
