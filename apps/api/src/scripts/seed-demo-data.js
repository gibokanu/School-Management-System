import { ROLES, getCapabilitiesForRole } from '@ssms/shared';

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
import { connectMongo, disconnectMongo } from '../db/mongoose.js';
import { hashPassword } from '../utils/password.js';
import { isCliEntrypoint } from './script-entrypoint.js';

const schoolCode = 'SHT';
const demoPassword = 'DemoPass123';

async function resetDemoSchool() {
  const school = await School.findOne({ normalizedCode: schoolCode });
  if (!school) return;
  const schoolId = school._id;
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
  await School.deleteOne({ _id: schoolId });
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
  if (score >= 80) return { grade: 'A', remark: 'Excellent' };
  if (score >= 70) return { grade: 'B', remark: 'Very good' };
  if (score >= 60) return { grade: 'C', remark: 'Good' };
  if (score >= 50) return { grade: 'D', remark: 'Satisfactory' };
  return { grade: 'F', remark: 'Needs support' };
}

export async function seedDemoData() {
  await connectMongo();
  await resetDemoSchool();
  const school = await School.create({
    name: 'St. Theresa Secondary School - Juba',
    code: schoolCode,
    normalizedCode: schoolCode,
    currency: 'SSP',
    defaultCurrency: 'SSP',
    phone: '+211912345678',
    email: 'admin@sttheresa.example',
    location: {
      state: 'Central Equatoria',
      county: 'Juba',
      payam: 'Munuki',
      boma: 'Hai Referendum',
      landmark: 'Near Gudele Road',
    },
    receiptSettings: {
      receiptPrefix: schoolCode,
      receiptPattern: 'SHT-{YEAR}-{TERM}-{SEQUENCE}',
      sequencePadding: 6,
      nextSequence: 1,
    },
  });
  const admin = await createUser(
    school._id,
    'Mary Nyok',
    'admin@sttheresa.example',
    ROLES.SCHOOL_ADMIN,
  );
  const bursar = await createUser(
    school._id,
    'James Lual',
    'bursar@sttheresa.example',
    ROLES.BURSAR,
  );
  const teacher = await createUser(
    school._id,
    'Grace Achan',
    'teacher@sttheresa.example',
    ROLES.TEACHER,
  );

  const year = await AcademicYear.create({
    schoolId: school._id,
    name: '2026',
    startDate: new Date('2026-01-05'),
    endDate: new Date('2026-12-11'),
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
      startDate: new Date('2026-01-12'),
      endDate: new Date('2026-04-03'),
      status: 'active',
      createdBy: admin._id,
      updatedBy: admin._id,
    },
    {
      schoolId: school._id,
      academicYearId: year._id,
      name: 'Term 2',
      order: 2,
      startDate: new Date('2026-05-04'),
      endDate: new Date('2026-08-07'),
      createdBy: admin._id,
      updatedBy: admin._id,
    },
    {
      schoolId: school._id,
      academicYearId: year._id,
      name: 'Term 3',
      order: 3,
      startDate: new Date('2026-09-07'),
      endDate: new Date('2026-12-11'),
      createdBy: admin._id,
      updatedBy: admin._id,
    },
  ]);
  const classLevels = await ClassLevel.insertMany(
    ['Senior 1', 'Senior 2', 'Senior 3', 'Senior 4'].map((name, index) => ({
      schoolId: school._id,
      name,
      code: `S${index + 1}`,
      order: index + 1,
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
    ['English', 'Mathematics', 'Biology', 'History'].map((name) => ({
      schoolId: school._id,
      code: name.slice(0, 3).toUpperCase(),
      name,
      applicableClassLevelIds: classLevels.map((item) => item._id),
      createdBy: admin._id,
      updatedBy: admin._id,
    })),
  );
  const gradingScale = await GradingScale.create({
    schoolId: school._id,
    name: 'South Sudan Secondary Default',
    passMark: 50,
    isDefault: true,
    status: 'active',
    bands: [
      { min: 80, max: 100, grade: 'A', remark: 'Excellent' },
      { min: 70, max: 79, grade: 'B', remark: 'Very good' },
      { min: 60, max: 69, grade: 'C', remark: 'Good' },
      { min: 50, max: 59, grade: 'D', remark: 'Satisfactory' },
      { min: 0, max: 49, grade: 'F', remark: 'Needs support' },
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
    ['Ayen', 'Deng', 'female'],
    ['Bol', 'Majok', 'male'],
    ['Nyandeng', 'Akech', 'female'],
    ['Deng', 'Gatluak', 'male'],
    ['Awut', 'Garang', 'female'],
    ['Lual', 'Makuei', 'male'],
    ['Adut', 'Chol', 'female'],
    ['Mabior', 'Atem', 'male'],
  ];
  const students = [];
  for (const [index, [firstName, lastName, gender]] of names.entries()) {
    const guardian = await Guardian.create({
      schoolId: school._id,
      firstName: `${lastName}`,
      lastName: 'Family',
      relationship: index % 2 ? 'mother' : 'father',
      phone: `+21191${String(2300000 + index).padStart(7, '0')}`,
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
        admissionNumber: `SHT-2026-${String(index + 1).padStart(3, '0')}`,
        firstName,
        lastName,
        gender,
        dateOfBirth: new Date(`${2010 + (index % 4)}-05-12`),
        classLevelId: classLevel._id,
        streamId: stream._id,
        academicYearId: year._id,
        termId: terms[0]._id,
        guardianIds: [guardian._id],
        address: school.location,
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
      currency: 'SSP',
      effectiveFrom: new Date('2026-01-01'),
      status: 'active',
      items: [
        { name: 'Tuition', category: 'tuition', amount: 120000 + index * 15000 },
        { name: 'Examination', category: 'examination', amount: 20000 },
        { name: 'PTA', category: 'pta', amount: 10000 },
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
      currency: 'SSP',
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
      receiptNumber: `SHT-2026-T1-${String(receiptSequence).padStart(6, '0')}`,
      sequence: receiptSequence,
      amount: paidAmount,
      currency: 'SSP',
      issuedBy: bursar._id,
    });
    payment.receiptId = receipt._id;
    await payment.save();
    receiptSequence += 1;
  }

  const attendanceDates = ['2026-02-02', '2026-02-03', '2026-02-04'];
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
    name: 'English Term 1',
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
  await School.updateOne(
    { _id: school._id },
    { $set: { 'receiptSettings.nextSequence': receiptSequence } },
  );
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
    .finally(disconnectMongo)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
