import { z } from 'zod';

export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  SCHOOL_ADMIN: 'school_admin',
  HEADTEACHER: 'headteacher',
  REGISTRAR: 'registrar',
  BURSAR_CASHIER: 'bursar_cashier',
  BURSAR: 'bursar',
  CASHIER: 'cashier',
  FINANCE_MANAGER: 'finance_manager',
  ACADEMIC_ADMIN: 'academic_admin',
  TEACHER: 'teacher',
  CLASS_TEACHER: 'class_teacher',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const CAPABILITIES = Object.freeze({
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DISABLE: 'user:disable',
  ROLE_ASSIGN: 'role:assign',
  SCHOOL_READ: 'school:read',
  SCHOOL_UPDATE: 'school:update',
  ACADEMIC_YEAR_CREATE: 'academic-year:create',
  ACADEMIC_YEAR_UPDATE: 'academic-year:update',
  ACADEMIC_YEAR_ACTIVATE: 'academic-year:activate',
  TERM_CREATE: 'term:create',
  TERM_UPDATE: 'term:update',
  TERM_ACTIVATE: 'term:activate',
  CLASS_LEVEL_CREATE: 'class-level:create',
  CLASS_LEVEL_UPDATE: 'class-level:update',
  STREAM_CREATE: 'stream:create',
  STREAM_UPDATE: 'stream:update',
  SUBJECT_CREATE: 'subject:create',
  SUBJECT_UPDATE: 'subject:update',
  GRADING_SCALE_MANAGE: 'grading-scale:manage',
  ASSESSMENT_CONFIG_MANAGE: 'assessment-config:manage',
  ASSESSMENT_READ: 'assessment:read',
  ASSESSMENT_DEFINE: 'assessment:define',
  MARKS_ENTER: 'marks:enter',
  MARKS_SUBMIT: 'marks:submit',
  MARKS_CORRECT: 'marks:correct',
  TEACHING_ASSIGNMENT_MANAGE: 'teaching-assignment:manage',
  RECEIPT_SETTINGS_MANAGE: 'receipt-settings:manage',
  REPORT_CARD_SETTINGS_MANAGE: 'report-card-settings:manage',
  STUDENT_READ: 'student:read',
  STUDENT_CREATE: 'student:create',
  STUDENT_UPDATE: 'student:update',
  STUDENT_ARCHIVE: 'student:archive',
  ATTENDANCE_READ: 'attendance:read',
  ATTENDANCE_RECORD: 'attendance:record',
  ATTENDANCE_CORRECT: 'attendance:correct',
  FEE_CREATE: 'fee:create',
  FEE_UPDATE: 'fee:update',
  PAYMENT_CREATE: 'payment:create',
  PAYMENT_RECORD: 'payment:record',
  PAYMENT_VOID: 'payment:void',
  PAYMENT_REFUND: 'payment:refund',
  RECEIPT_VIEW: 'receipt:view',
  FINANCE_REPORTS: 'finance:reports',
  FINANCE_ADJUSTMENT_CREATE: 'finance-adjustment:create',
  WAIVER_APPROVE: 'waiver:approve',
  RESULT_SUBMIT: 'result:submit',
  RESULT_REVIEW: 'result:review',
  RESULT_APPROVE: 'result:approve',
  RESULT_RELEASE: 'result:release',
  RESULT_REOPEN: 'result:reopen',
  REPORT_CARD_VIEW: 'reportcard:view',
  REPORT_CARD_GENERATE: 'report-card:generate',
  PROMOTION_EXECUTE: 'promotion:execute',
  PROMOTION_COMMIT: 'promotion:commit',
  DASHBOARD_VIEW: 'dashboard:view',
  REPORT_READ: 'report:read',
  REPORT_EXPORT: 'report:export',
  PLATFORM_ADMIN: 'platform:admin',
  BACKUP_MANAGE: 'backup:manage',
  OPERATIONS_VIEW: 'operations:view',
  AUDIT_LOG_VIEW: 'audit-log:view',
});

export const CAPABILITY_VALUES = Object.freeze(Object.values(CAPABILITIES));

export const ROLE_CAPABILITIES = Object.freeze({
  [ROLES.SUPER_ADMIN]: CAPABILITY_VALUES,
  [ROLES.SCHOOL_ADMIN]: [
    CAPABILITIES.USER_CREATE,
    CAPABILITIES.USER_READ,
    CAPABILITIES.USER_UPDATE,
    CAPABILITIES.USER_DISABLE,
    CAPABILITIES.ROLE_ASSIGN,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.SCHOOL_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_CREATE,
    CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
    CAPABILITIES.TERM_CREATE,
    CAPABILITIES.TERM_UPDATE,
    CAPABILITIES.TERM_ACTIVATE,
    CAPABILITIES.CLASS_LEVEL_CREATE,
    CAPABILITIES.CLASS_LEVEL_UPDATE,
    CAPABILITIES.STREAM_CREATE,
    CAPABILITIES.STREAM_UPDATE,
    CAPABILITIES.SUBJECT_CREATE,
    CAPABILITIES.SUBJECT_UPDATE,
    CAPABILITIES.GRADING_SCALE_MANAGE,
    CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    CAPABILITIES.ASSESSMENT_READ,
    CAPABILITIES.ASSESSMENT_DEFINE,
    CAPABILITIES.MARKS_ENTER,
    CAPABILITIES.MARKS_SUBMIT,
    CAPABILITIES.MARKS_CORRECT,
    CAPABILITIES.TEACHING_ASSIGNMENT_MANAGE,
    CAPABILITIES.RECEIPT_SETTINGS_MANAGE,
    CAPABILITIES.REPORT_CARD_SETTINGS_MANAGE,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_CREATE,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.STUDENT_ARCHIVE,
    CAPABILITIES.ATTENDANCE_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.ATTENDANCE_CORRECT,
    CAPABILITIES.FEE_CREATE,
    CAPABILITIES.FEE_UPDATE,
    CAPABILITIES.PAYMENT_CREATE,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.PAYMENT_VOID,
    CAPABILITIES.PAYMENT_REFUND,
    CAPABILITIES.RECEIPT_VIEW,
    CAPABILITIES.FINANCE_REPORTS,
    CAPABILITIES.FINANCE_ADJUSTMENT_CREATE,
    CAPABILITIES.WAIVER_APPROVE,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.RESULT_REVIEW,
    CAPABILITIES.RESULT_APPROVE,
    CAPABILITIES.RESULT_RELEASE,
    CAPABILITIES.RESULT_REOPEN,
    CAPABILITIES.REPORT_CARD_VIEW,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.PROMOTION_EXECUTE,
    CAPABILITIES.PROMOTION_COMMIT,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
    CAPABILITIES.PLATFORM_ADMIN,
    CAPABILITIES.BACKUP_MANAGE,
    CAPABILITIES.OPERATIONS_VIEW,
    CAPABILITIES.AUDIT_LOG_VIEW,
  ],
  [ROLES.HEADTEACHER]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
    CAPABILITIES.TERM_UPDATE,
    CAPABILITIES.TERM_ACTIVATE,
    CAPABILITIES.CLASS_LEVEL_UPDATE,
    CAPABILITIES.STREAM_UPDATE,
    CAPABILITIES.SUBJECT_UPDATE,
    CAPABILITIES.GRADING_SCALE_MANAGE,
    CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    CAPABILITIES.ASSESSMENT_READ,
    CAPABILITIES.ASSESSMENT_DEFINE,
    CAPABILITIES.MARKS_SUBMIT,
    CAPABILITIES.MARKS_CORRECT,
    CAPABILITIES.TEACHING_ASSIGNMENT_MANAGE,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.STUDENT_ARCHIVE,
    CAPABILITIES.ATTENDANCE_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.ATTENDANCE_CORRECT,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.RESULT_REVIEW,
    CAPABILITIES.RESULT_APPROVE,
    CAPABILITIES.RESULT_RELEASE,
    CAPABILITIES.RESULT_REOPEN,
    CAPABILITIES.REPORT_CARD_VIEW,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.PROMOTION_EXECUTE,
    CAPABILITIES.PROMOTION_COMMIT,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
    CAPABILITIES.OPERATIONS_VIEW,
    CAPABILITIES.AUDIT_LOG_VIEW,
  ],
  [ROLES.REGISTRAR]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_CREATE,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.ATTENDANCE_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.REPORT_CARD_VIEW,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
  ],
  [ROLES.BURSAR_CASHIER]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.FEE_CREATE,
    CAPABILITIES.FEE_UPDATE,
    CAPABILITIES.PAYMENT_CREATE,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.RECEIPT_VIEW,
    CAPABILITIES.FINANCE_REPORTS,
    CAPABILITIES.FINANCE_ADJUSTMENT_CREATE,
    CAPABILITIES.WAIVER_APPROVE,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
  ],
  [ROLES.BURSAR]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.FEE_CREATE,
    CAPABILITIES.FEE_UPDATE,
    CAPABILITIES.PAYMENT_CREATE,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.RECEIPT_VIEW,
    CAPABILITIES.FINANCE_REPORTS,
    CAPABILITIES.FINANCE_ADJUSTMENT_CREATE,
    CAPABILITIES.WAIVER_APPROVE,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
  ],
  [ROLES.CASHIER]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.PAYMENT_CREATE,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.RECEIPT_VIEW,
    CAPABILITIES.FINANCE_REPORTS,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
  ],
  [ROLES.FINANCE_MANAGER]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.FEE_CREATE,
    CAPABILITIES.FEE_UPDATE,
    CAPABILITIES.PAYMENT_CREATE,
    CAPABILITIES.PAYMENT_RECORD,
    CAPABILITIES.PAYMENT_REFUND,
    CAPABILITIES.RECEIPT_VIEW,
    CAPABILITIES.FINANCE_REPORTS,
    CAPABILITIES.FINANCE_ADJUSTMENT_CREATE,
    CAPABILITIES.WAIVER_APPROVE,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
    CAPABILITIES.OPERATIONS_VIEW,
    CAPABILITIES.AUDIT_LOG_VIEW,
  ],
  [ROLES.ACADEMIC_ADMIN]: [
    CAPABILITIES.USER_READ,
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ACADEMIC_YEAR_CREATE,
    CAPABILITIES.ACADEMIC_YEAR_UPDATE,
    CAPABILITIES.ACADEMIC_YEAR_ACTIVATE,
    CAPABILITIES.TERM_CREATE,
    CAPABILITIES.TERM_UPDATE,
    CAPABILITIES.TERM_ACTIVATE,
    CAPABILITIES.CLASS_LEVEL_CREATE,
    CAPABILITIES.CLASS_LEVEL_UPDATE,
    CAPABILITIES.STREAM_CREATE,
    CAPABILITIES.STREAM_UPDATE,
    CAPABILITIES.SUBJECT_CREATE,
    CAPABILITIES.SUBJECT_UPDATE,
    CAPABILITIES.GRADING_SCALE_MANAGE,
    CAPABILITIES.ASSESSMENT_CONFIG_MANAGE,
    CAPABILITIES.ASSESSMENT_READ,
    CAPABILITIES.ASSESSMENT_DEFINE,
    CAPABILITIES.MARKS_ENTER,
    CAPABILITIES.MARKS_SUBMIT,
    CAPABILITIES.MARKS_CORRECT,
    CAPABILITIES.TEACHING_ASSIGNMENT_MANAGE,
    CAPABILITIES.STUDENT_READ,
    CAPABILITIES.STUDENT_UPDATE,
    CAPABILITIES.ATTENDANCE_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.RESULT_REVIEW,
    CAPABILITIES.RESULT_APPROVE,
    CAPABILITIES.RESULT_RELEASE,
    CAPABILITIES.RESULT_REOPEN,
    CAPABILITIES.REPORT_CARD_VIEW,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.PROMOTION_EXECUTE,
    CAPABILITIES.PROMOTION_COMMIT,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
    CAPABILITIES.OPERATIONS_VIEW,
  ],
  [ROLES.TEACHER]: [
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ASSESSMENT_READ,
    CAPABILITIES.MARKS_ENTER,
    CAPABILITIES.MARKS_SUBMIT,
    CAPABILITIES.ATTENDANCE_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.REPORT_CARD_VIEW,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
  ],
  [ROLES.CLASS_TEACHER]: [
    CAPABILITIES.SCHOOL_READ,
    CAPABILITIES.ASSESSMENT_READ,
    CAPABILITIES.MARKS_ENTER,
    CAPABILITIES.MARKS_SUBMIT,
    CAPABILITIES.ATTENDANCE_READ,
    CAPABILITIES.ATTENDANCE_RECORD,
    CAPABILITIES.RESULT_SUBMIT,
    CAPABILITIES.REPORT_CARD_VIEW,
    CAPABILITIES.REPORT_CARD_GENERATE,
    CAPABILITIES.DASHBOARD_VIEW,
    CAPABILITIES.REPORT_READ,
    CAPABILITIES.REPORT_EXPORT,
  ],
});

export const SECONDARY_CLASS_LEVELS = Object.freeze([
  { name: 'JSS 1', code: 'JSS1', order: 1 },
  { name: 'JSS 2', code: 'JSS2', order: 2 },
  { name: 'JSS 3', code: 'JSS3', order: 3 },
  { name: 'SSS 1', code: 'SSS1', order: 4 },
  { name: 'SSS 2', code: 'SSS2', order: 5 },
  { name: 'SSS 3', code: 'SSS3', order: 6 },
]);

export const SECONDARY_CLASS_LEVEL_NAMES = Object.freeze(
  SECONDARY_CLASS_LEVELS.map((level) => level.name),
);

export const SCHOOL_PROFILE = Object.freeze({
  name: "Methodist Boys' High School",
  shortName: 'MBHS',
  code: 'MBHS',
  formerName: "Wesleyan Methodist Boys' High School",
  motto: 'Laboramus Exspectantes',
  mottoMeaning: 'We labour expecting',
  foundedYear: 1874,
  foundedDate: '1874-04-06',
  founder: 'Rev. Benjamin Tregaskis',
  firstPrincipal: 'Rev. Joseph Claudius May',
  phone: '+23276563304',
  officePhone: '+232 263 311',
  email: 'info@mbhs.org.sl',
  currency: 'SLE',
  addressLine: 'Kissy Mess Mess, Freetown, Sierra Leone',
  postalAddress: 'P.O. Box 113, Freetown, Sierra Leone',
  officeHours:
    'School office: 8:00am-4:00pm during term time, 9:00am-3:00pm during school holidays',
  sections: Object.freeze([
    'Intermediate School (JSS 1 to JSS 3)',
    'Senior School (SSS 1 to SSS 3)',
  ]),
  location: Object.freeze({
    state: 'Western Area',
    county: 'Western Area Urban',
    payam: 'Kissy',
    boma: 'Kissy Mess Mess',
    landmark: 'P.O. Box 113, Freetown',
  }),
});

export const SCHOOL_HOUSES = Object.freeze([
  Object.freeze({
    name: 'Swindale',
    color: 'Red',
    hex: '#C8102E',
    motto: 'We lead others follow',
  }),
  Object.freeze({
    name: 'Valcacell',
    color: 'Blue',
    hex: '#1B4F9C',
    motto: 'Victory is our aim',
  }),
  Object.freeze({
    name: 'Alpha',
    color: 'Yellow',
    hex: '#E8A812',
    motto: 'With God all things are possible',
  }),
  Object.freeze({
    name: 'Miezal',
    color: 'Green',
    hex: '#1E7A46',
    motto: 'In God we trust',
  }),
]);

export const SCHOOL_HOUSE_NAMES = Object.freeze(SCHOOL_HOUSES.map((house) => house.name));

export const CREST_SYMBOLISM = Object.freeze([
  Object.freeze({
    symbol: 'Lion',
    meaning:
      'The lion at the top of the shield signifies the Lion Mountains, the hills overlooking Freetown, the capital city in which the school was founded.',
  }),
  Object.freeze({
    symbol: 'Shield',
    meaning:
      'The shield on which the symbols rest signifies that students of this renowned institution should not be afraid to go ever forward in life.',
  }),
  Object.freeze({
    symbol: 'Eagle',
    meaning: 'The eagle signifies that current and former students should always aim and soar high.',
  }),
  Object.freeze({
    symbol: 'Palm tree',
    meaning: "The palm tree symbolizes the country's natural resources.",
  }),
  Object.freeze({
    symbol: "The founder's 'II' sign",
    meaning: 'The II sign is the symbol of the founder, Benjamin Tregaskis.',
  }),
  Object.freeze({
    symbol: 'Cross',
    meaning: 'The cross symbolizes the Methodist denomination of the school.',
  }),
  Object.freeze({
    symbol: 'Motto scroll',
    meaning:
      'The scroll at the bottom contains the school motto, "Laboramus Exspectantes" - Latin for "We labour expecting".',
  }),
]);

export const SCHOOL_TIMELINE = Object.freeze([
  Object.freeze({
    year: '1871',
    event:
      'Rev. Benjamin Tregaskis, Wesleyan Mission superintendent, buys a house at Falconbridge Battery, Freetown, for the proposed denominational school.',
  }),
  Object.freeze({
    year: '1874',
    event:
      "The Wesleyan Methodist Boys' High School opens at 7:00am on Monday 6 April 1874 with eight foundation pupils. Rev. Joseph Claudius May is appointed first Principal and serves for 28 years until his death on 4 September 1902.",
  }),
  Object.freeze({
    year: '1880',
    event:
      "The Methodist Girls' High School is established by James Taylor under the auspices of the Wesleyan Society, the sister school to MBHS.",
  }),
  Object.freeze({
    year: '1885',
    event:
      "MBHS becomes the first school in Freetown to have a marching band. The band debuts during the school's thanksgiving celebrations, leading the procession to church and back to the school grounds.",
  }),
  Object.freeze({
    year: '1960',
    event:
      'The school moves from Soldier Street to its present site at Kissy Mess Mess in the east end of Freetown, where the current buildings were erected in the 1960s.',
  }),
  Object.freeze({
    year: '2024',
    event:
      "The school celebrates its 150th anniversary (sesquicentennial) in March 2024. On 6 September 2024 the Old Boys unveil the new 18-classroom Matthew Dingie Building, allowing the school to return to a single-shift system.",
  }),
]);

export const SCHOOL_SONG = Object.freeze([
  Object.freeze({
    title: 'Chorus',
    lines: Object.freeze([
      'Pass the motto round, boys, and to it be true,',
      'Laboramus Exspectantes',
      'Laboramus Exspectantes',
      'Pass the motto round, boys, and to it be true.',
    ]),
  }),
  Object.freeze({
    title: 'Verse 1',
    lines: Object.freeze([
      'We are young and tender and our hearts are gay,',
      'Let us follow ever what the sages say.',
      'Pass the motto round, boys, and to it be true,',
      'Laboramus Exspectantes',
      'Laboramus Exspectantes',
      'Pass the motto round, boys, and to it be true.',
    ]),
  }),
  Object.freeze({
    title: 'Verse 2',
    lines: Object.freeze([
      'Life is big before us and our prospects bright,',
      'What should make us anxious if we do the right?',
      'Pass the motto round, boys, and to it be true,',
      'Laboramus Exspectantes',
      'Laboramus Exspectantes',
      'Pass the motto round, boys, and to it be true.',
    ]),
  }),
  Object.freeze({
    title: 'Verse 3',
    lines: Object.freeze([
      'Old boys of our Nursery, in the common name,',
      'Let us lift our country to the height of fame.',
      'Pass the motto round, boys, and to it be true,',
      'Laboramus Exspectantes',
      'Laboramus Exspectantes',
      'Pass the motto round, boys, and to it be true.',
    ]),
  }),
  Object.freeze({
    title: 'Verse 4',
    lines: Object.freeze([
      'Long may be the tilling and the sowing late,',
      'But the fruit will ripen, if we toil and wait.',
      'Pass the motto round, boys, and to it be true,',
      'Laboramus Exspectantes',
      'Laboramus Exspectantes',
      'Pass the motto round, boys, and to it be true.',
    ]),
  }),
]);

export const OLD_BOYS_CHAPTERS = Object.freeze([
  Object.freeze({
    name: 'Old Methodians Association (Freetown)',
    location: 'Main Regent Road, Imatt, Freetown, Sierra Leone',
    note: 'Home chapter in Sierra Leone, coordinating Old Boys\' projects at Kissy Mess Mess.',
    url: 'http://www.mbhs.com/',
  }),
  Object.freeze({
    name: "Methodist Boys' High School Old Boys' Association UK",
    location: 'London, United Kingdom',
    note: 'UK branch of the global Old Boys network. Meets on the third Sunday of each month at The Lambeth Mission, 3-5 Lambeth Road, London SE1 7DQ at 4:00pm.',
    url: 'https://www.mbhs.edu.sl/',
  }),
  Object.freeze({
    name: "Methodist Boys' High School Alumni Association Texas",
    location: 'Texas, United States of America',
    note: 'US 501(c)(3) alumni chapter supporting the rebuilding of the alma mater through financial and moral support.',
    url: 'https://mbhsalumniassociationtx.org/',
  }),
  Object.freeze({
    name: 'MBHS Old Boys USA Chapters',
    location: 'Washington DC Metro, Georgia, and New York/New Jersey, USA',
    note: 'United States chapters working with the Freetown and UK associations under the MBHS Global Network Initiative.',
    url: 'http://www.mbhsobauk.com/index.php/about-us/',
  }),
]);

export const CURRENCIES = Object.freeze({
  SLE: 'SLE',
  USD: 'USD',
  SSP: 'SSP',
});

export const CURRENCY_VALUES = Object.freeze(Object.values(CURRENCIES));

export const COMMON_STATUSES = Object.freeze({
  ACTIVE: 'active',
  DISABLED: 'disabled',
  ARCHIVED: 'archived',
  PENDING: 'pending',
});

export const RESULT_STATUSES = Object.freeze({
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  RETURNED: 'returned',
  APPROVED: 'approved',
  LOCKED: 'locked',
  RELEASED: 'released',
  REOPENED: 'reopened',
});

export const apiSuccessSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
  meta: z.unknown().nullable().default(null),
  error: z.null(),
});

export const fieldErrorSchema = z.object({
  field: z.string(),
  code: z.string(),
  message: z.string(),
});

export const apiErrorSchema = z.object({
  success: z.literal(false),
  data: z.null(),
  meta: z.null(),
  error: z.object({
    code: z.string(),
    message: z.string(),
    fieldErrors: z.array(fieldErrorSchema).optional(),
  }),
});

export const roleSchema = z.enum(ROLE_VALUES);
export const capabilitySchema = z.enum(CAPABILITY_VALUES);
export const currencySchema = z.enum(CURRENCY_VALUES);

export function isValidRole(value) {
  return ROLE_VALUES.includes(value);
}

export function isValidCapability(value) {
  return CAPABILITY_VALUES.includes(value);
}

export function hasCapability(userCapabilities = [], capability) {
  return Array.isArray(userCapabilities) && userCapabilities.includes(capability);
}

export function getCapabilitiesForRole(role) {
  return ROLE_CAPABILITIES[role] ?? [];
}

export function roleHasCapability(role, capability) {
  return hasCapability(getCapabilitiesForRole(role), capability);
}

export function hasRole(userRole, allowedRoles = []) {
  return allowedRoles.includes(userRole);
}
