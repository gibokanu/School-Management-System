import { School } from '../../../models/School.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../../../services/audit.service.js';
import { AppError } from '../../../utils/app-error.js';

function sanitizeSchool(school) {
  return {
    id: school._id.toString(),
    name: school.name,
    code: school.code,
    logoUrl: school.logoUrl ?? '',
    stampUrl: school.stampUrl ?? '',
    currency: school.currency ?? school.defaultCurrency ?? 'SLE',
    phone: school.phone ?? '',
    email: school.email ?? '',
    location: school.location ?? {},
    receiptPrefix: school.receiptPrefix ?? school.receiptSettings?.receiptPrefix ?? 'MBHS',
    receiptSettings: school.receiptSettings ?? {},
    reportCardSettings: school.reportCardSettings ?? {},
    gradingSettings: school.gradingSettings ?? {},
    academicSettings: school.academicSettings ?? {},
    status: school.status,
  };
}

export function previewReceiptNumber(school, settings = school.receiptSettings ?? {}) {
  const padding = settings.sequencePadding ?? 6;
  const sequence = String(settings.nextSequence ?? 1).padStart(padding, '0');
  const schoolCode = settings.includeSchoolCode === false ? '' : `${school.code}-`;
  const year = settings.includeAcademicYear === false ? '' : '2026-';
  const term = settings.includeTerm === false ? '' : 'T1-';
  return `${schoolCode}${year}${term}${sequence}`;
}

function validateReceiptSettings(settings = {}) {
  if (settings.receiptPattern && !settings.receiptPattern.includes('{SEQUENCE}')) {
    throw new AppError('INVALID_RECEIPT_PATTERN', 'Receipt pattern must include {SEQUENCE}.', 400);
  }
}

export async function getCurrentSchool(req) {
  const school = req.user.schoolId
    ? await School.findById(req.user.schoolId)
    : await School.findOne({ status: { $ne: 'archived' } }).sort({ createdAt: 1 });
  if (!school) throw new AppError('NOT_FOUND', 'School profile was not found.', 404);
  return {
    school,
    data: { school: sanitizeSchool(school), receiptPreview: previewReceiptNumber(school) },
  };
}

export async function updateCurrentSchool({ req, data, context }) {
  const { school } = await getCurrentSchool(req);
  validateReceiptSettings(data.receiptSettings);
  const before = sanitizeSchool(school);

  // Merge, so a partial update cannot reset the receipt sequence.
  const receiptSettings = { ...school.receiptSettings, ...data.receiptSettings };
  Object.assign(school, data, { receiptSettings });
  if (data.currency) school.defaultCurrency = data.currency;
  if (data.code) school.normalizedCode = data.code.trim().toUpperCase();
  await school.save();

  const action = data.receiptSettings
    ? AUDIT_ACTIONS.RECEIPT_SETTINGS_UPDATED
    : data.reportCardSettings
      ? AUDIT_ACTIONS.REPORT_CARD_SETTINGS_UPDATED
      : AUDIT_ACTIONS.SCHOOL_UPDATED;

  await recordAuditEvent({
    schoolId: school._id,
    actorId: req.user.sub,
    action,
    entityType: 'School',
    entityId: school._id,
    before,
    after: sanitizeSchool(school),
    ...context,
  });

  return { school: sanitizeSchool(school), receiptPreview: previewReceiptNumber(school) };
}
