import '../../src/models/AuditLog.js';
import '../../src/models/RefreshToken.js';
import '../../src/models/School.js';
import '../../src/models/User.js';
import '../../src/modules/academics/models/AcademicYear.js';
import '../../src/modules/academics/models/AssessmentConfiguration.js';
import '../../src/modules/academics/models/ClassLevel.js';
import '../../src/modules/academics/models/GradingScale.js';
import '../../src/modules/academics/models/Stream.js';
import '../../src/modules/academics/models/Subject.js';
import '../../src/modules/academics/models/Term.js';
import '../../src/modules/assessments/models/AssessmentDefinition.js';
import '../../src/modules/assessments/models/MarkRecord.js';
import '../../src/modules/assessments/models/TeachingAssignment.js';
import '../../src/modules/attendance/models/AttendanceRecord.js';
import '../../src/modules/fees/models/FeeLedgerEntry.js';
import '../../src/modules/fees/models/FeeStructure.js';
import '../../src/modules/fees/models/Payment.js';
import '../../src/modules/fees/models/Receipt.js';
import '../../src/modules/fees/models/StudentFeeAccount.js';
import '../../src/modules/people/models/Guardian.js';
import '../../src/modules/people/models/Student.js';
import '../../src/modules/platform/models/BackupRecord.js';
import '../../src/modules/platform/models/OperationalEvent.js';
import '../../src/modules/reports/models/AcademicHistory.js';
import '../../src/modules/reports/models/EnrollmentRecord.js';
import '../../src/modules/reports/models/PromotionRecord.js';
import '../../src/modules/reports/models/ReportCard.js';
import '../../src/modules/reports/models/StudentResult.js';

export const registeredModelNames = [
  'School',
  'User',
  'AcademicYear',
  'Term',
  'ClassLevel',
  'Stream',
  'Subject',
  'GradingScale',
  'AssessmentConfiguration',
  'Guardian',
  'Student',
  'StudentFeeAccount',
  'FeeStructure',
  'FeeLedgerEntry',
  'Payment',
  'Receipt',
  'AttendanceRecord',
  'AssessmentDefinition',
  'TeachingAssignment',
  'MarkRecord',
  'StudentResult',
  'ReportCard',
  'PromotionRecord',
  'EnrollmentRecord',
  'AcademicHistory',
  'BackupRecord',
  'OperationalEvent',
  'AuditLog',
  'RefreshToken',
];
