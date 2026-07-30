import mongoose from 'mongoose';

const guardianSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    firstName: { type: String, required: true, trim: true },
    middleName: { type: String, trim: true },
    lastName: { type: String, required: true, trim: true },
    relationship: {
      type: String,
      required: true,
      enum: ['father', 'mother', 'guardian', 'relative', 'sponsor', 'other'],
    },
    phone: { type: String, required: true, trim: true },
    alternatePhone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    occupation: { type: String, trim: true },
    address: {
      state: { type: String, trim: true },
      county: { type: String, trim: true },
      payam: { type: String, trim: true },
      boma: { type: String, trim: true },
      landmark: { type: String, trim: true },
    },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

guardianSchema.index({ schoolId: 1, phone: 1 }, { unique: true });
guardianSchema.index({ schoolId: 1, lastName: 1, firstName: 1 });

export const Guardian = mongoose.model('Guardian', guardianSchema);
