import { CURRENCY_VALUES, SCHOOL_PROFILE, SECONDARY_CLASS_LEVEL_NAMES } from '@ssms/shared';
import mongoose from 'mongoose';

const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    normalizedCode: { type: String, required: true, trim: true, uppercase: true, unique: true },
    logoUrl: { type: String, trim: true },
    stampUrl: { type: String, trim: true },
    currency: { type: String, enum: CURRENCY_VALUES, default: SCHOOL_PROFILE.currency },
    defaultCurrency: { type: String, enum: CURRENCY_VALUES, default: SCHOOL_PROFILE.currency },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    location: {
      state: { type: String, trim: true },
      county: { type: String, trim: true },
      payam: { type: String, trim: true },
      boma: { type: String, trim: true },
      landmark: { type: String, trim: true },
    },
    receiptPrefix: { type: String, trim: true, uppercase: true },
    receiptSettings: {
      receiptPrefix: { type: String, trim: true, uppercase: true, default: SCHOOL_PROFILE.code },
      receiptPattern: {
        type: String,
        trim: true,
        default: '{SCHOOL_CODE}-{YEAR}-{TERM}-{SEQUENCE}',
      },
      sequencePadding: { type: Number, default: 6 },
      resetPolicy: { type: String, enum: ['never', 'yearly', 'termly'], default: 'yearly' },
      nextSequence: { type: Number, default: 1 },
      includeSchoolCode: { type: Boolean, default: true },
      includeAcademicYear: { type: Boolean, default: true },
      includeTerm: { type: Boolean, default: true },
    },
    reportCardSettings: {
      showSchoolLogo: { type: Boolean, default: true },
      showSchoolStamp: { type: Boolean, default: true },
      showAttendance: { type: Boolean, default: true },
      showPosition: { type: Boolean, default: false },
      showFeeNote: { type: Boolean, default: false },
      showClassTeacherComment: { type: Boolean, default: true },
      showHeadteacherComment: { type: Boolean, default: true },
      showPromotionDecision: { type: Boolean, default: true },
      footerText: { type: String, trim: true },
      signatureLabels: [{ type: String, trim: true }],
      formatStatus: { type: String, default: 'pending_pilot_confirmation' },
    },
    gradingSettings: { type: mongoose.Schema.Types.Mixed, default: {} },
    academicSettings: {
      supportedClassLevels: {
        type: [String],
        default: () => [...SECONDARY_CLASS_LEVEL_NAMES],
      },
      numberOfTerms: { type: Number, default: 3 },
      termNames: { type: [String], default: ['Term 1', 'Term 2', 'Term 3'] },
    },
    featureFlags: {
      reportingExports: { type: Boolean, default: true },
      maintenanceMode: { type: Boolean, default: false },
      gpa: { type: Boolean, default: false },
      ranking: { type: Boolean, default: true },
    },
    maintenanceMode: {
      enabled: { type: Boolean, default: false },
      message: { type: String, trim: true },
      scheduledFrom: { type: Date },
      scheduledTo: { type: Date },
    },
    platformSettings: {
      backupRetentionDays: { type: Number, default: 30 },
      cacheTtlSeconds: { type: Number, default: 60 },
      exportRowLimit: { type: Number, default: 10000 },
    },
    status: {
      type: String,
      enum: ['active', 'disabled', 'archived'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true },
);

schoolSchema.pre('validate', function normalizeSchool(next) {
  if (this.code) this.normalizedCode = this.code.trim().toUpperCase();
  next();
});

schoolSchema.index({ status: 1, normalizedCode: 1 });

export const School = mongoose.model('School', schoolSchema);
