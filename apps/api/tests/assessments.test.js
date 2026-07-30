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
import { Guardian } from '../src/modules/people/models/Guardian.js';
import { Student } from '../src/modules/people/models/Student.js';
import { StudentFeeAccount } from '../src/modules/fees/models/StudentFeeAccount.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;
const app = createApp();

async function createSchool(code = 'JDSS') {
  return School.create({ name: `${code} Secondary School`, code, normalizedCode: code });
}

async function createUser({ school, role = ROLES.SCHOOL_ADMIN, email = 'admin@example.com' }) {
  return User.create({
    schoolId: school._id,
    fullName: role === ROLES.TEACHER ? 'Teacher User' : 'Academic User',
    email,
    role,
    capabilities: getCapabilitiesForRole(role),
    passwordHash: await hashPassword('ValidPass123'),
  });
}

async function auth(role = ROLES.SCHOOL_ADMIN, schoolCode = 'JDSS', email = 'admin@example.com') {
  const school = await createSchool(schoolCode);
  await createUser({ school, role, email });
  const agent = request.agent(app);
  const login = await agent.post('/api/v1/auth/login').send({ email, password: 'ValidPass123' });
  return { agent, token: login.body.data.accessToken, school };
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

async function setupAcademicAssessment() {
  const authContext = await auth();
  const { agent, token, school } = authContext;
  const teacher = await createUser({ school, role: ROLES.TEACHER, email: 'teacher@example.com' });
  const teacherAgent = request.agent(app);
  const teacherLogin = await teacherAgent
    .post('/api/v1/auth/login')
    .send({ email: 'teacher@example.com', password: 'ValidPass123' });

  const classList = await agent.get('/api/v1/class-levels').set(bearer(token));
  const classLevelId = classList.body.data.classLevels[0].id;
  const stream = await agent
    .post('/api/v1/streams')
    .set(bearer(token))
    .send({ classLevelId, name: 'A', code: 'A' });
  const year = await agent.post('/api/v1/academic-years').set(bearer(token)).send({
    name: '2026',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  });
  const term = await agent.post('/api/v1/terms').set(bearer(token)).send({
    academicYearId: year.body.data.academicYear.id,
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
      name: 'Default Term Assessment',
      academicYearId: year.body.data.academicYear.id,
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
        { min: 80, max: 100, grade: 'A', remark: 'Excellent' },
        { min: 50, max: 79, grade: 'P', remark: 'Pass' },
        { min: 0, max: 49, grade: 'F', remark: 'Improve' },
      ],
    });
  const student = await agent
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
        {
          firstName: 'Deng',
          lastName: 'Akol',
          relationship: 'father',
          phone: '+211912345678',
        },
      ],
    });
  const definition = await agent.post('/api/v1/assessment-definitions').set(bearer(token)).send({
    academicYearId: year.body.data.academicYear.id,
    termId: term.body.data.term.id,
    classLevelId,
    streamId: stream.body.data.stream.id,
    subjectId: subject.body.data.subject.id,
    assessmentConfigurationId: config.body.data.assessmentConfiguration.id,
    gradingScaleId: scale.body.data.gradingScale.id,
    name: 'English Term 1',
    status: 'active',
  });
  return {
    ...authContext,
    teacher,
    teacherAgent,
    teacherToken: teacherLogin.body.data.accessToken,
    classLevelId,
    streamId: stream.body.data.stream.id,
    academicYearId: year.body.data.academicYear.id,
    termId: term.body.data.term.id,
    subjectId: subject.body.data.subject.id,
    definitionId: definition.body.data.assessmentDefinition.id,
    studentId: student.body.data.student.id,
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
    TeachingAssignment.init(),
    AssessmentDefinition.init(),
    MarkRecord.init(),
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
    TeachingAssignment.deleteMany({}),
    AssessmentDefinition.deleteMany({}),
    MarkRecord.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('assessments and marks', () => {
  it('requires teacher subject and class assignment before marks entry', async () => {
    const setup = await setupAcademicAssessment();
    const denied = await setup.teacherAgent
      .post('/api/v1/marks/bulk')
      .set(bearer(setup.teacherToken))
      .send({
        assessmentDefinitionId: setup.definitionId,
        marks: [
          {
            studentId: setup.studentId,
            components: [
              { code: 'CW', rawScore: 30 },
              { code: 'EXAM', rawScore: 50 },
            ],
          },
        ],
      });
    expect(denied.status).toBe(403);

    const assignment = await setup.agent
      .post('/api/v1/teaching-assignments')
      .set(bearer(setup.token))
      .send({
        teacherId: setup.teacher._id.toString(),
        academicYearId: setup.academicYearId,
        termId: setup.termId,
        classLevelId: setup.classLevelId,
        streamId: setup.streamId,
        subjectId: setup.subjectId,
      });
    expect(assignment.status).toBe(201);
  });

  it('saves draft marks, validates max scores and computes grades from snapshots', async () => {
    const setup = await setupAcademicAssessment();
    await setup.agent.post('/api/v1/teaching-assignments').set(bearer(setup.token)).send({
      teacherId: setup.teacher._id.toString(),
      academicYearId: setup.academicYearId,
      termId: setup.termId,
      classLevelId: setup.classLevelId,
      streamId: setup.streamId,
      subjectId: setup.subjectId,
    });

    const invalid = await setup.teacherAgent
      .post('/api/v1/marks/bulk')
      .set(bearer(setup.teacherToken))
      .send({
        assessmentDefinitionId: setup.definitionId,
        marks: [
          {
            studentId: setup.studentId,
            components: [
              { code: 'CW', rawScore: 41 },
              { code: 'EXAM', rawScore: 50 },
            ],
          },
        ],
      });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('MARK_EXCEEDS_MAX_SCORE');

    const saved = await setup.teacherAgent
      .post('/api/v1/marks/bulk')
      .set(bearer(setup.teacherToken))
      .send({
        assessmentDefinitionId: setup.definitionId,
        marks: [
          {
            studentId: setup.studentId,
            components: [
              { code: 'CW', rawScore: 32 },
              { code: 'EXAM', rawScore: 48 },
            ],
          },
        ],
      });
    expect(saved.status).toBe(201);
    expect(saved.body.data.marks[0].status).toBe('draft');
    expect(saved.body.data.marks[0].calculation.total).toBe(80);
    expect(saved.body.data.marks[0].calculation.grade).toBe('A');
    expect(
      saved.body.data.marks[0].calculation.assessmentConfigurationSnapshot.components,
    ).toHaveLength(2);
    expect(await AuditLog.countDocuments({ action: 'MARKS_SAVED' })).toBe(1);
  });

  it('handles absent and exempt marks and submits marks', async () => {
    const setup = await setupAcademicAssessment();
    await setup.agent.post('/api/v1/teaching-assignments').set(bearer(setup.token)).send({
      teacherId: setup.teacher._id.toString(),
      academicYearId: setup.academicYearId,
      termId: setup.termId,
      classLevelId: setup.classLevelId,
      streamId: setup.streamId,
      subjectId: setup.subjectId,
    });
    const saved = await setup.teacherAgent
      .post('/api/v1/marks/bulk')
      .set(bearer(setup.teacherToken))
      .send({
        assessmentDefinitionId: setup.definitionId,
        marks: [
          {
            studentId: setup.studentId,
            components: [
              { code: 'CW', status: 'exempt' },
              { code: 'EXAM', status: 'absent' },
            ],
          },
        ],
      });
    expect(saved.body.data.marks[0].calculation.possibleWeight).toBe(60);
    expect(saved.body.data.marks[0].calculation.total).toBe(0);

    const submitted = await setup.teacherAgent
      .post('/api/v1/marks/submit')
      .set(bearer(setup.teacherToken))
      .send({ assessmentDefinitionId: setup.definitionId });
    expect(submitted.status).toBe(200);
    expect(submitted.body.data.marks[0].status).toBe('submitted');
    expect(await AuditLog.countDocuments({ action: 'MARKS_SUBMITTED' })).toBe(1);
  });

  it('stores correction history without losing raw marks', async () => {
    const setup = await setupAcademicAssessment();
    await setup.agent.post('/api/v1/teaching-assignments').set(bearer(setup.token)).send({
      teacherId: setup.teacher._id.toString(),
      academicYearId: setup.academicYearId,
      termId: setup.termId,
      classLevelId: setup.classLevelId,
      streamId: setup.streamId,
      subjectId: setup.subjectId,
    });
    const saved = await setup.teacherAgent
      .post('/api/v1/marks/bulk')
      .set(bearer(setup.teacherToken))
      .send({
        assessmentDefinitionId: setup.definitionId,
        status: 'submitted',
        marks: [
          {
            studentId: setup.studentId,
            components: [
              { code: 'CW', rawScore: 20 },
              { code: 'EXAM', rawScore: 40 },
            ],
          },
        ],
      });
    const corrected = await setup.agent
      .post(`/api/v1/marks/${saved.body.data.marks[0].id}/correct`)
      .set(bearer(setup.token))
      .send({
        reason: 'Verified script correction.',
        components: [
          { code: 'CW', rawScore: 30 },
          { code: 'EXAM', rawScore: 50 },
        ],
      });
    expect(corrected.status).toBe(200);
    expect(corrected.body.data.mark.corrections).toHaveLength(1);
    expect(corrected.body.data.mark.corrections[0].before.components[0].rawScore).toBe(20);
    expect(corrected.body.data.mark.components[0].rawScore).toBe(30);
    expect(await AuditLog.countDocuments({ action: 'MARKS_CORRECTED' })).toBe(1);
  });

  it('keeps final result approval and report cards outside this milestone', async () => {
    const setup = await setupAcademicAssessment();
    const approval = await setup.agent
      .post('/api/v1/results/approve')
      .set(bearer(setup.token))
      .send({});
    expect(approval.status).toBe(404);
  });
});
