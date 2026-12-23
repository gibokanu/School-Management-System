import {
  ROLES,
  SCHOOL_HOUSE_NAMES,
  SCHOOL_PROFILE,
  SECONDARY_CLASS_LEVELS,
  getCapabilitiesForRole,
} from '@ssms/shared';

import { School } from '../models/School.js';
import { User } from '../models/User.js';
import { AcademicYear } from '../modules/academics/models/AcademicYear.js';
import { AssessmentConfiguration } from '../modules/academics/models/AssessmentConfiguration.js';
import { ClassLevel } from '../modules/academics/models/ClassLevel.js';
import { GradingScale } from '../modules/academics/models/GradingScale.js';
import { Stream } from '../modules/academics/models/Stream.js';
import { Subject } from '../modules/academics/models/Subject.js';
import { Term } from '../modules/academics/models/Term.js';
import { AssessmentDefinition } from '../modules/assessments/models/AssessmentDefinition.js';
import { MarkRecord } from '../modules/assessments/models/MarkRecord.js';
import { AttendanceRecord } from '../modules/attendance/models/AttendanceRecord.js';
import { FeeLedgerEntry } from '../modules/fees/models/FeeLedgerEntry.js';
import { FeeStructure } from '../modules/fees/models/FeeStructure.js';
import { Payment } from '../modules/fees/models/Payment.js';
import { Receipt } from '../modules/fees/models/Receipt.js';
import { StudentFeeAccount } from '../modules/fees/models/StudentFeeAccount.js';
import { Guardian } from '../modules/people/models/Guardian.js';
import { Student } from '../modules/people/models/Student.js';
import { ReportCard } from '../modules/reports/models/ReportCard.js';
import { StudentResult } from '../modules/reports/models/StudentResult.js';
import { connectDatabase, disconnectDatabase } from '../db/prisma.js';
import { hashPassword } from '../utils/password.js';
import { isCliEntrypoint } from './script-entrypoint.js';

const schoolCode = SCHOOL_PROFILE.code;
const retiredSchoolCodes = ['SHT'];
const demoPassword = 'DemoPass123';

async function resetDemoSchool() {
  const schools = await School.find({
    normalizedCode: { $in: [schoolCode, ...retiredSchoolCodes] },
  });
  for (const school of schools) {
    await clearSchool(school._id);
    await School.deleteOne({ _id: school._id });
  }
}

async function clearSchool(schoolId) {
  await Promise.all([
    User.deleteMany({ schoolId }),
    AcademicYear.deleteMany({ schoolId }),
    Term.deleteMany({ schoolId }),
    ClassLevel.deleteMany({ schoolId }),
    Stream.deleteMany({ schoolId }),
    Subject.deleteMany({ schoolId }),
    AssessmentConfiguration.deleteMany({ schoolId }),
    GradingScale.deleteMany({ schoolId }),
    Guardian.deleteMany({ schoolId }),
    Student.deleteMany({ schoolId }),
    StudentFeeAccount.deleteMany({ schoolId }),
    FeeStructure.deleteMany({ schoolId }),
    FeeLedgerEntry.deleteMany({ schoolId }),
    Payment.deleteMany({ schoolId }),
    Receipt.deleteMany({ schoolId }),
    AttendanceRecord.deleteMany({ schoolId }),
    AssessmentDefinition.deleteMany({ schoolId }),
    MarkRecord.deleteMany({ schoolId }),
    StudentResult.deleteMany({ schoolId }),
    ReportCard.deleteMany({ schoolId }),
  ]);
}

async function createUser(schoolId, fullName, email, role) {
  return User.create({
    schoolId,
    fullName,
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword(demoPassword),
  });
}

function gradeFor(score) {
  if (score >= 75) return { grade: 'A1', remark: 'Excellent' };
  if (score >= 70) return { grade: 'B2', remark: 'Very good' };
  if (score >= 65) return { grade: 'B3', remark: 'Good' };
  if (score >= 60) return { grade: 'C4', remark: 'Credit' };
  if (score >= 55) return { grade: 'C5', remark: 'Credit' };
  if (score >= 50) return { grade: 'C6', remark: 'Credit' };
  if (score >= 45) return { grade: 'D7', remark: 'Pass' };
  if (score >= 40) return { grade: 'E8', remark: 'Pass' };
  return { grade: 'F9', remark: 'Fail' };
}

export async function seedDemoData() {
  await connectDatabase();
  await resetDemoSchool();
  const school = await School.create({
    name: SCHOOL_PROFILE.name,
    code: schoolCode,
    normalizedCode: schoolCode,
    logoUrl: '/images/crest.png',
    currency: SCHOOL_PROFILE.currency,
    defaultCurrency: SCHOOL_PROFILE.currency,
    phone: SCHOOL_PROFILE.phone,
    email: SCHOOL_PROFILE.email,
    location: { ...SCHOOL_PROFILE.location },
    academicSettings: {
      supportedClassLevels: SECONDARY_CLASS_LEVELS.map((level) => level.name),
      numberOfTerms: 3,
      termNames: ['Term 1', 'Term 2', 'Term 3'],
    },
    receiptSettings: {
      receiptPrefix: schoolCode,
      receiptPattern: 'MBHS-{YEAR}-{TERM}-{SEQUENCE}',
      sequencePadding: 6,
      nextSequence: 1,
    },
    reportCardSettings: {
      footerText: `${SCHOOL_PROFILE.name}, ${SCHOOL_PROFILE.addressLine}. ${SCHOOL_PROFILE.motto}.`,
      signatureLabels: ['Class teacher', 'Principal'],
    },
  });
  const admin = await createUser(
    school._id,
    'James Kamara',
    'admin@mbhs.example',
    ROLES.SCHOOL_ADMIN,
  );
  const bursar = await createUser(
    school._id,
    'Mariama Sesay',
    'bursar@mbhs.example',
    ROLES.BURSAR,
  );
  const teacher = await createUser(
    school._id,
    'Abdul Conteh',
    'teacher@mbhs.example',
    ROLES.TEACHER,
  );

  const year = await AcademicYear.create({
    schoolId: school._id,
    name: '2026/2027',
    startDate: new Date('2026-09-07'),
    endDate: new Date('2027-07-16'),
    status: 'active',
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const terms = await Term.insertMany([
    {
      schoolId: school._id,
      academicYearId: year._id,
      name: 'Term 1',
      order: 1,
      startDate: new Date('2026-09-14'),
      endDate: new Date('2026-12-18'),
      status: 'active',
      createdBy: admin._id,
      updatedBy: admin._id,
    },
    {
      schoolId: school._id,
      academicYearId: year._id,
      name: 'Term 2',
      order: 2,
      startDate: new Date('2027-01-11'),
      endDate: new Date('2027-04-02'),
      createdBy: admin._id,
      updatedBy: admin._id,
    },
    {
      schoolId: school._id,
      academicYearId: year._id,
      name: 'Term 3',
      order: 3,
      startDate: new Date('2027-04-19'),
      endDate: new Date('2027-07-09'),
      createdBy: admin._id,
      updatedBy: admin._id,
    },
  ]);
  const classLevels = await ClassLevel.insertMany(
    SECONDARY_CLASS_LEVELS.map((level) => ({
      schoolId: school._id,
      name: level.name,
      code: level.code,
      order: level.order,
      createdBy: admin._id,
      updatedBy: admin._id,
    })),
  );
  const streams = await Stream.insertMany(
    classLevels.flatMap((classLevel) =>
      ['A', 'B'].map((code) => ({
        schoolId: school._id,
        classLevelId: classLevel._id,
        name: code,
        code,
        createdBy: admin._id,
        updatedBy: admin._id,
      })),
    ),
  );
  const subjects = await Subject.insertMany(
    [
      { code: 'ENG', name: 'English Language' },
      { code: 'MAT', name: 'Mathematics' },
      { code: 'ISC', name: 'Integrated Science' },
      { code: 'SOS', name: 'Social Studies' },
    ].map((subject) => ({
      schoolId: school._id,
      code: subject.code,
      name: subject.name,
      applicableClassLevelIds: classLevels.map((item) => item._id),
      createdBy: admin._id,
      updatedBy: admin._id,
    })),
  );
  const gradingScale = await GradingScale.create({
    schoolId: school._id,
    name: 'WAEC Secondary',
    passMark: 40,
    isDefault: true,
    status: 'active',
    bands: [
      { min: 75, max: 100, grade: 'A1', remark: 'Excellent' },
      { min: 70, max: 74, grade: 'B2', remark: 'Very good' },
      { min: 65, max: 69, grade: 'B3', remark: 'Good' },
      { min: 60, max: 64, grade: 'C4', remark: 'Credit' },
      { min: 55, max: 59, grade: 'C5', remark: 'Credit' },
      { min: 50, max: 54, grade: 'C6', remark: 'Credit' },
      { min: 45, max: 49, grade: 'D7', remark: 'Pass' },
      { min: 40, max: 44, grade: 'E8', remark: 'Pass' },
      { min: 0, max: 39, grade: 'F9', remark: 'Fail' },
    ],
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  const assessmentConfig = await AssessmentConfiguration.create({
    schoolId: school._id,
    academicYearId: year._id,
    termId: terms[0]._id,
    name: 'Term Assessment',
    isDefault: true,
    status: 'active',
    components: [
      { name: 'Coursework', code: 'CW', weight: 40, maxScore: 40, order: 1 },
      { name: 'Exam', code: 'EXAM', weight: 60, maxScore: 60, order: 2 },
    ],
    createdBy: admin._id,
    updatedBy: admin._id,
  });

  const names = [
    ['Mohamed', 'Kamara'],
    ['Abdul', 'Sesay'],
    ['Ibrahim', 'Koroma'],
    ['Joseph', 'Conteh'],
    ['Samuel', 'Bangura'],
    ['Alusine', 'Turay'],
    ['Emmanuel', 'Jalloh'],
    ['Sahr', 'Mansaray'],
  ];
  const students = [];
  for (const [index, [firstName, lastName]] of names.entries()) {
    const guardian = await Guardian.create({
      schoolId: school._id,
      firstName: lastName,
      lastName: 'Family',
      relationship: index % 2 ? 'mother' : 'father',
      phone: `+23276${String(560100 + index).padStart(6, '0')}`,
      address: school.location,
      createdBy: admin._id,
      updatedBy: admin._id,
    });
    const classLevel = classLevels[index % classLevels.length];
    const stream = streams.find(
      (item) => item.classLevelId.toString() === classLevel._id.toString(),
    );
    students.push(
      await Student.create({
        schoolId: school._id,
        admissionNumber: `MBHS-2026-${String(index + 1).padStart(3, '0')}`,
        firstName,
        lastName,
        gender: 'male',
        dateOfBirth: new Date(`${2009 + (index % 6)}-03-15`),
        classLevelId: classLevel._id,
        streamId: stream._id,
        house: SCHOOL_HOUSE_NAMES[index % SCHOOL_HOUSE_NAMES.length],
        academicYearId: year._id,
        termId: terms[0]._id,
        guardianIds: [guardian._id],
        address: school.location,
        nationality: 'Sierra Leonean',
        createdBy: admin._id,
        updatedBy: admin._id,
      }),
    );
  }

  const feeStructures = await FeeStructure.insertMany(
    classLevels.map((classLevel, index) => ({
      schoolId: school._id,
      academicYearId: year._id,
      termId: terms[0]._id,
      classLevelId: classLevel._id,
      name: `${classLevel.name} Term 1 Fees`,
      currency: 'SLE',
      effectiveFrom: new Date('2026-01-01'),
      status: 'active',
      items: [
        { name: 'Tuition', category: 'tuition', amount: 1500 + index * 200 },
        { name: 'Examination', category: 'examination', amount: 250 },
        { name: 'PTA', category: 'pta', amount: 100 },
      ],
      createdBy: bursar._id,
      updatedBy: bursar._id,
    })),
  );

  let receiptSequence = 1;
  for (const [index, student] of students.entries()) {
    const structure = feeStructures.find(
      (item) => item.classLevelId.toString() === student.classLevelId.toString(),
    );
    const account = await StudentFeeAccount.create({
      schoolId: school._id,
      studentId: student._id,
      currency: 'SLE',
      createdBy: bursar._id,
      updatedBy: bursar._id,
    });
    const chargeTotal = structure.items.reduce((total, item) => total + item.amount, 0);
    await FeeLedgerEntry.create({
      schoolId: school._id,
      studentId: student._id,
      accountId: account._id,
      academicYearId: year._id,
      termId: terms[0]._id,
      type: 'charge',
      description: `${structure.name}: required charges`,
      debit: chargeTotal,
      referenceType: 'FeeStructure',
      referenceId: structure._id,
      createdBy: bursar._id,
    });
    const paidAmount = index % 3 === 0 ? chargeTotal : Math.round(chargeTotal * 0.55);
    const payment = await Payment.create({
      schoolId: school._id,
      studentId: student._id,
      accountId: account._id,
      academicYearId: year._id,
      termId: terms[0]._id,
      amount: paidAmount,
      method: index % 2 ? 'mobile_money' : 'cash',
      reference: `DEMO-${index + 1}`,
      idempotencyKey: `demo-payment-${index + 1}`,
      receivedBy: bursar._id,
    });
    await FeeLedgerEntry.create({
      schoolId: school._id,
      studentId: student._id,
      accountId: account._id,
      academicYearId: year._id,
      termId: terms[0]._id,
      type: 'payment',
      description: 'Demo payment received',
      credit: paidAmount,
      referenceType: 'Payment',
      referenceId: payment._id,
      createdBy: bursar._id,
    });
    const receipt = await Receipt.create({
      schoolId: school._id,
      studentId: student._id,
      paymentId: payment._id,
      receiptNumber: `MBHS-2026-T1-${String(receiptSequence).padStart(6, '0')}`,
      sequence: receiptSequence,
      amount: paidAmount,
      currency: 'SLE',
      issuedBy: bursar._id,
    });
    payment.receiptId = receipt._id;
    await payment.save();
    receiptSequence += 1;
  }

  const attendanceDates = ['2026-10-05', '2026-10-06', '2026-10-07'];
  await AttendanceRecord.insertMany(
    students.flatMap((student, studentIndex) =>
      attendanceDates.map((date, dateIndex) => ({
        schoolId: school._id,
        studentId: student._id,
        classLevelId: student.classLevelId,
        streamId: student.streamId,
        academicYearId: year._id,
        termId: terms[0]._id,
        attendanceDate: new Date(date),
        status: ['present', 'present', 'late', 'absent'][(studentIndex + dateIndex) % 4],
        markedBy: teacher._id,
      })),
    ),
  );

  const subject = subjects[0];
  const assessmentDefinition = await AssessmentDefinition.create({
    schoolId: school._id,
    academicYearId: year._id,
    termId: terms[0]._id,
    classLevelId: classLevels[0]._id,
    streamId: streams[0]._id,
    subjectId: subject._id,
    assessmentConfigurationId: assessmentConfig._id,
    gradingScaleId: gradingScale._id,
    name: 'English Language Term 1',
    maxScore: 100,
    status: 'active',
    createdBy: teacher._id,
    updatedBy: teacher._id,
  });
  for (const [index, student] of students.slice(0, 2).entries()) {
    const total = 72 + index * 8;
    const grade = gradeFor(total);
    const mark = await MarkRecord.create({
      schoolId: school._id,
      assessmentDefinitionId: assessmentDefinition._id,
      studentId: student._id,
      subjectId: subject._id,
      teacherId: teacher._id,
      academicYearId: year._id,
      termId: terms[0]._id,
      classLevelId: student.classLevelId,
      streamId: student.streamId,
      components: [
        { code: 'CW', rawScore: 30 + index },
        { code: 'EXAM', rawScore: 42 + index * 7 },
      ],
      calculation: { total, grade: grade.grade, remark: grade.remark },
      status: 'submitted',
      submittedAt: new Date(),
      submittedBy: teacher._id,
      createdBy: teacher._id,
      updatedBy: teacher._id,
    });
    const result = await StudentResult.create({
      schoolId: school._id,
      studentId: student._id,
      academicYearId: year._id,
      termId: terms[0]._id,
      classLevelId: student.classLevelId,
      streamId: student.streamId,
      subjects: [
        {
          subjectId: subject._id,
          subjectName: subject.name,
          markRecordId: mark._id,
          teacherId: teacher._id,
          componentMarks: mark.components,
          finalMark: total,
          grade: grade.grade,
          remark: grade.remark,
          gradingScaleSnapshot: gradingScale.toJSON(),
          assessmentConfigurationSnapshot: assessmentConfig.toJSON(),
        },
      ],
      total,
      average: total,
      position: index + 1,
      passStatus: 'pass',
      promotionEligibility: 'promote',
      status: 'released',
      releasedAt: new Date(),
      generatedBy: admin._id,
    });
    await ReportCard.create({
      schoolId: school._id,
      studentResultId: result._id,
      studentId: student._id,
      snapshot: {
        school: { name: school.name, code: school.code },
        student: { firstName: student.firstName, lastName: student.lastName },
        subjects: result.subjects,
        total,
        average: total,
        passStatus: 'pass',
        promotionDecision: 'Promote',
        attendance: { percentage: 83 },
      },
      generatedBy: admin._id,
    });
  }
  school.receiptSettings.nextSequence = receiptSequence;
  await school.save();
  return {
    school: school.name,
    users: 3,
    students: students.length,
    guardians: students.length,
    feeStructures: feeStructures.length,
    payments: students.length,
    attendanceRecords: students.length * attendanceDates.length,
    reportCards: 2,
    demoPassword,
  };
}

if (isCliEntrypoint(import.meta.url)) {
  seedDemoData()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .finally(disconnectDatabase)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
