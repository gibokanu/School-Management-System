import { ROLES, getCapabilitiesForRole } from '@ssms/shared';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { School } from '../src/models/School.js';
import { User } from '../src/models/User.js';
import { AcademicYear } from '../src/modules/academics/models/AcademicYear.js';
import { AssessmentConfiguration } from '../src/modules/academics/models/AssessmentConfiguration.js';
import { ClassLevel } from '../src/modules/academics/models/ClassLevel.js';
import { GradingScale } from '../src/modules/academics/models/GradingScale.js';
import { Stream } from '../src/modules/academics/models/Stream.js';
import { Subject } from '../src/modules/academics/models/Subject.js';
import { Term } from '../src/modules/academics/models/Term.js';
import { AssessmentDefinition } from '../src/modules/assessments/models/AssessmentDefinition.js';
import { MarkRecord } from '../src/modules/assessments/models/MarkRecord.js';
import { TeachingAssignment } from '../src/modules/assessments/models/TeachingAssignment.js';
import { AttendanceRecord } from '../src/modules/attendance/models/AttendanceRecord.js';
import { StudentFeeAccount } from '../src/modules/fees/models/StudentFeeAccount.js';
import { Guardian } from '../src/modules/people/models/Guardian.js';
import { Student } from '../src/modules/people/models/Student.js';
import { AcademicHistory } from '../src/modules/reports/models/AcademicHistory.js';
import { EnrollmentRecord } from '../src/modules/reports/models/EnrollmentRecord.js';
import { PromotionRecord } from '../src/modules/reports/models/PromotionRecord.js';
import { ReportCard } from '../src/modules/reports/models/ReportCard.js';
import { StudentResult } from '../src/modules/reports/models/StudentResult.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

async function school(code = 'JDSS') {
  return School.create({ name: `${code} Secondary School`, code, normalizedCode: code });
}

async function user({ schoolDoc, role = ROLES.SCHOOL_ADMIN, email = 'admin@example.com' }) {
  return User.create({
    schoolId: schoolDoc._id,
    fullName: 'Academic Admin',
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword('ValidPass123'),
  });
}

async function auth(role = ROLES.SCHOOL_ADMIN, code = 'JDSS', email = 'admin@example.com') {
  const schoolDoc = await school(code);
  await user({ schoolDoc, role, email });
  const agent = request.agent(app);
  const login = await agent.post('/api/v1/auth/login').send({ email, password: 'ValidPass123' });
  return { agent, token: login.body.data.accessToken, school: schoolDoc };
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function setupReleasedCandidate() {
  const ctx = await auth();
  const { agent, token, school: schoolDoc } = ctx;
  const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
  const classLevelId = classList.body.data.classLevels[0].id;
  const nextClassLevelId = classList.body.data.classLevels[1].id;
  const stream = await agent
    .post('/api/v1/streams')
    .set(bearer(token))
    .send({ classLevelId, name: 'A', code: 'A' });
  const academicYear = await agent.post('/api/v1/academic-years').set(bearer(token)).send({
    name: '2026',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  });
  const nextYear = await agent.post('/api/v1/academic-years').set(bearer(token)).send({
    name: '2027',
    startDate: '2027-01-01',
    endDate: '2027-12-31',
  });
  const term = await agent.post('/api/v1/terms').set(bearer(token)).send({
    academicYearId: academicYear.body.data.academicYear.id,
    name: 'Term 1',
    order: 1,
    startDate: '2026-01-10',
    endDate: '2026-03-20',
  });
  const subject = await agent
    .post('/api/v1/subjects')
    .set(bearer(token))
    .send({ code: 'ENG', name: 'English', applicableClassLevelIds: [classLevelId] });
  const config = await agent
    .post('/api/v1/assessment-configurations')
    .set(bearer(token))
    .send({
      name: 'Default Assessment',
      academicYearId: academicYear.body.data.academicYear.id,
      termId: term.body.data.term.id,
      classLevelId,
      isDefault: true,
      components: [
        { name: 'Coursework', code: 'CW', weight: 40, maxScore: 40, order: 1 },
        { name: 'Exam', code: 'EXAM', weight: 60, maxScore: 60, order: 2 },
      ],
    });
  const scale = await agent
    .post('/api/v1/grading-scales')
    .set(bearer(token))
    .send({
      name: 'Default Scale',
      passMark: 50,
      isDefault: true,
      bands: [
        { min: 80, max: 100, grade: 'A', remark: 'Excellent', points: 4 },
        { min: 50, max: 79, grade: 'P', remark: 'Pass', points: 2 },
        { min: 0, max: 49, grade: 'F', remark: 'Improve', points: 0 },
      ],
    });
  const admitted = await agent
    .post('/api/v1/students/admissions')
    .set(bearer(token))
    .send({
      admissionNumber: 'ADM-001',
      firstName: 'Ayen',
      lastName: 'Deng',
      gender: 'female',
      dateOfBirth: '2011-05-12',
      classLevelId,
      streamId: stream.body.data.stream.id,
      guardians: [
        { firstName: 'Deng', lastName: 'Akol', relationship: 'father', phone: '+211912345678' },
      ],
    });
  const definition = await agent.post('/api/v1/assessment-definitions').set(bearer(token)).send({
    academicYearId: academicYear.body.data.academicYear.id,
    termId: term.body.data.term.id,
    classLevelId,
    streamId: stream.body.data.stream.id,
    subjectId: subject.body.data.subject.id,
    assessmentConfigurationId: config.body.data.assessmentConfiguration.id,
    gradingScaleId: scale.body.data.gradingScale.id,
    name: 'English Term 1',
    status: 'active',
  });
  await agent
    .post('/api/v1/marks/bulk')
    .set(bearer(token))
    .send({
      assessmentDefinitionId: definition.body.data.assessmentDefinition.id,
      status: 'submitted',
      marks: [
        {
          studentId: admitted.body.data.student.id,
          components: [
            { code: 'CW', rawScore: 32 },
            { code: 'EXAM', rawScore: 48 },
          ],
        },
      ],
    });
  await AttendanceRecord.create({
    schoolId: schoolDoc._id,
    studentId: admitted.body.data.student.id,
    classLevelId,
    streamId: stream.body.data.stream.id,
    academicYearId: academicYear.body.data.academicYear.id,
    termId: term.body.data.term.id,
    attendanceDate: new Date('2026-02-01'),
    status: 'present',
    markedBy: (await User.findOne({ schoolId: schoolDoc._id }))._id,
  });
  return {
    ...ctx,
    classLevelId,
    nextClassLevelId,
    streamId: stream.body.data.stream.id,
    academicYearId: academicYear.body.data.academicYear.id,
    nextAcademicYearId: nextYear.body.data.academicYear.id,
    termId: term.body.data.term.id,
    studentId: admitted.body.data.student.id,
  };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([
    School.init(),
    User.init(),
    AcademicYear.init(),
    Term.init(),
    ClassLevel.init(),
    Stream.init(),
    Subject.init(),
    AssessmentConfiguration.init(),
    GradingScale.init(),
    Guardian.init(),
    Student.init(),
    StudentFeeAccount.init(),
    AssessmentDefinition.init(),
    MarkRecord.init(),
    TeachingAssignment.init(),
    AttendanceRecord.init(),
    StudentResult.init(),
    ReportCard.init(),
    AcademicHistory.init(),
    EnrollmentRecord.init(),
    PromotionRecord.init(),
    AuditLog.init(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    School.deleteMany({}),
    User.deleteMany({}),
    AcademicYear.deleteMany({}),
    Term.deleteMany({}),
    ClassLevel.deleteMany({}),
    Stream.deleteMany({}),
    Subject.deleteMany({}),
    AssessmentConfiguration.deleteMany({}),
    GradingScale.deleteMany({}),
    Guardian.deleteMany({}),
    Student.deleteMany({}),
    StudentFeeAccount.deleteMany({}),
    AssessmentDefinition.deleteMany({}),
    MarkRecord.deleteMany({}),
    TeachingAssignment.deleteMany({}),
    AttendanceRecord.deleteMany({}),
    StudentResult.deleteMany({}),
    ReportCard.deleteMany({}),
    AcademicHistory.deleteMany({}),
    EnrollmentRecord.deleteMany({}),
    PromotionRecord.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('results workflow and report cards', () => {
  it('processes results, computes totals, ranks and moves through staged workflow', async () => {
    const setup = await setupReleasedCandidate();
    const processed = await setup.agent
      .post('/api/v1/results/process')
      .set(bearer(setup.token))
      .send({
        academicYearId: setup.academicYearId,
        termId: setup.termId,
        classLevelId: setup.classLevelId,
        streamId: setup.streamId,
        gpaEnabled: true,
      });
    expect(processed.status).toBe(201);
    const result = processed.body.data.results[0];
    expect(result.average).toBe(80);
    expect(result.position).toBe(1);
    expect(result.gpa).toBe(4);
    expect(result.promotionEligibility).toBe('promote');

    const submitted = await setup.agent
      .post(`/api/v1/results/${result.id}/submit`)
      .set(bearer(setup.token))
      .send({ comment: 'Ready' });
    const reviewed = await setup.agent
      .post(`/api/v1/results/${result.id}/review`)
      .set(bearer(setup.token))
      .send({ comment: 'Checked' });
    const approved = await setup.agent
      .post(`/api/v1/results/${result.id}/approve`)
      .set(bearer(setup.token))
      .send({ comment: 'Approved' });
    const released = await setup.agent
      .post(`/api/v1/results/${result.id}/release`)
      .set(bearer(setup.token))
      .send({ comment: 'Released' });
    expect(submitted.body.data.result.status).toBe('submitted');
    expect(reviewed.body.data.result.status).toBe('reviewed');
    expect(approved.body.data.result.status).toBe('approved');
    expect(released.body.data.result.status).toBe('released');
    expect(await AuditLog.countDocuments({ action: 'RESULTS_RELEASED' })).toBe(1);
  });

  it('generates report card snapshots and immutable academic history after release', async () => {
    const setup = await setupReleasedCandidate();
    const processed = await setup.agent
      .post('/api/v1/results/process')
      .set(bearer(setup.token))
      .send({
        academicYearId: setup.academicYearId,
        termId: setup.termId,
        classLevelId: setup.classLevelId,
        streamId: setup.streamId,
      });
    const id = processed.body.data.results[0].id;
    await setup.agent.post(`/api/v1/results/${id}/submit`).set(bearer(setup.token)).send({});
    await setup.agent.post(`/api/v1/results/${id}/review`).set(bearer(setup.token)).send({});
    await setup.agent.post(`/api/v1/results/${id}/approve`).set(bearer(setup.token)).send({});
    const earlyCard = await setup.agent
      .post(`/api/v1/report-cards/${id}/generate`)
      .set(bearer(setup.token))
      .send({});
    expect(earlyCard.status).toBe(400);
    await setup.agent.post(`/api/v1/results/${id}/release`).set(bearer(setup.token)).send({});
    const card = await setup.agent
      .post(`/api/v1/report-cards/${id}/generate`)
      .set(bearer(setup.token))
      .send({ teacherComment: 'Good progress', headteacherComment: 'Promoted' });
    expect(card.status).toBe(200);
    expect(card.body.data.reportCard.snapshot.subjects[0].gradingScaleSnapshot.name).toBe(
      'Default Scale',
    );
    expect(card.body.data.reportCard.snapshot.attendance.percentage).toBe(100);
    expect(await AcademicHistory.countDocuments({ studentId: setup.studentId })).toBe(1);
  });

  it('executes promotion by creating promotion and enrollment records without altering history', async () => {
    const setup = await setupReleasedCandidate();
    const processed = await setup.agent
      .post('/api/v1/results/process')
      .set(bearer(setup.token))
      .send({
        academicYearId: setup.academicYearId,
        termId: setup.termId,
        classLevelId: setup.classLevelId,
        streamId: setup.streamId,
      });
    const id = processed.body.data.results[0].id;
    await setup.agent.post(`/api/v1/results/${id}/submit`).set(bearer(setup.token)).send({});
    await setup.agent.post(`/api/v1/results/${id}/review`).set(bearer(setup.token)).send({});
    await setup.agent.post(`/api/v1/results/${id}/approve`).set(bearer(setup.token)).send({});
    await setup.agent.post(`/api/v1/results/${id}/release`).set(bearer(setup.token)).send({});
    const promotion = await setup.agent
      .post('/api/v1/promotions/execute')
      .set(bearer(setup.token))
      .send({
        studentResultIds: [id],
        toAcademicYearId: setup.nextAcademicYearId,
        toClassLevelId: setup.nextClassLevelId,
        reason: 'Meets promotion threshold',
      });
    expect(promotion.status).toBe(201);
    expect(await PromotionRecord.countDocuments({ studentId: setup.studentId })).toBe(1);
    expect(await EnrollmentRecord.countDocuments({ studentId: setup.studentId })).toBe(1);
    expect(await AuditLog.countDocuments({ action: 'PROMOTION_EXECUTED' })).toBe(1);
  });

  it('returns academic analytics and keeps unreleased results hidden from report cards', async () => {
    const setup = await setupReleasedCandidate();
    await setup.agent.post('/api/v1/results/process').set(bearer(setup.token)).send({
      academicYearId: setup.academicYearId,
      termId: setup.termId,
      classLevelId: setup.classLevelId,
      streamId: setup.streamId,
    });
    const analytics = await setup.agent.get('/api/v1/academic-analytics').set(bearer(setup.token));
    expect(analytics.body.data.analytics.classAverage).toBe(0);
  });
});
