# Secondary School Management System

Version 1.0 Release Candidate foundation for a South Sudan secondary school management system.

## Frozen Implementation Baseline

- `Secondary_School_Management_System_MVP_Planning_v1.0`
- `Secondary_School_Management_System_Software_Design_Specification_v1.2_Final`
- `Secondary_School_Management_System_UI_Prototype_Guide_v1.1_Final`

Do not modify the frozen planning documents.

## Architecture Summary

- `apps/web`: React 19 + Vite frontend with React Router 8, session context, protected routes, login, logout, forced password change, role-aware navigation, executive dashboard, and offline draft preservation for attendance and marks.
- `apps/api`: Express + Mongoose API with authentication, school setup, academic structure, people records, attendance management, finance, assessments, results, platform operations, RBAC middleware, audit logging, and health/readiness routes.
- `packages/shared`: Canonical roles, capabilities, role-capability mapping, validation helpers, and response envelope schemas.
- `docs`: Implementation status, deployment, operations, backup/recovery, API reference, installation and role guides.

## Authentication Architecture

- Email/password login only. Phone numbers may be stored but are not login identifiers.
- Access tokens are short-lived JWTs and are held in frontend memory only.
- Refresh tokens are random opaque values stored as SHA-256 hashes in MongoDB and delivered to browsers through an HTTP-only cookie.
- Refresh rotates tokens on every successful use. Reuse of a revoked/replaced token revokes the token family and records `TOKEN_REUSE_DETECTED`.
- Logout revokes the current refresh token. Logout-all revokes all active refresh tokens for the user.
- Password change requires the current password, enforces strength rules, prevents reuse, and revokes existing sessions.
- Cookie-backed auth mutation routes use credentialed CORS restricted to `CLIENT_URL`, SameSite cookies, and a production origin check.

## RBAC Model

Roles are defined in `packages/shared`:

`super_admin`, `school_admin`, `headteacher`, `registrar`, `bursar_cashier`, `bursar`, `cashier`, `finance_manager`, `academic_admin`, `teacher`, `class_teacher`.

Capabilities include:

`user:create`, `user:read`, `user:update`, `user:disable`, `role:assign`, `school:read`, `school:update`, `academic-year:create`, `academic-year:update`, `academic-year:activate`, `term:create`, `term:update`, `term:activate`, `class-level:create`, `class-level:update`, `stream:create`, `stream:update`, `subject:create`, `subject:update`, `grading-scale:manage`, `assessment-config:manage`, `assessment:read`, `assessment:define`, `marks:enter`, `marks:submit`, `marks:correct`, `teaching-assignment:manage`, `receipt-settings:manage`, `report-card-settings:manage`, `student:read`, `student:create`, `student:update`, `student:archive`, `attendance:read`, `attendance:record`, `attendance:correct`, `fee:create`, `fee:update`, `payment:create`, `payment:record`, `payment:void`, `payment:refund`, `receipt:view`, `finance:reports`, `finance-adjustment:create`, `waiver:approve`, `result:submit`, `result:review`, `result:approve`, `result:release`, `result:reopen`, `reportcard:view`, `report-card:generate`, `promotion:execute`, `promotion:commit`, `dashboard:view`, `report:read`, `report:export`, `platform:admin`, `backup:manage`, `operations:view`, `audit-log:view`.

Backend middleware is the enforcement source. Frontend visibility is usability only.

## API Routes

Auth:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/logout-all`
- `GET /api/v1/auth/me`
- `PATCH /api/v1/auth/change-password`

Users:

- `GET /api/v1/users`
- `GET /api/v1/users/:id`
- `POST /api/v1/users`
- `PATCH /api/v1/users/:id`
- `POST /api/v1/users/:id/disable`
- `POST /api/v1/users/:id/enable`
- `POST /api/v1/users/:id/reset-password`

Health:

- `GET /api/v1/health`
- `GET /api/v1/readiness`

Setup and academics:

- `GET /api/v1/school`
- `PATCH /api/v1/school`
- `GET|POST /api/v1/academic-years`
- `GET|PATCH /api/v1/academic-years/:id`
- `POST /api/v1/academic-years/:id/activate`
- `POST /api/v1/academic-years/:id/close`
- `POST /api/v1/academic-years/:id/archive`
- `GET|POST /api/v1/terms`
- `GET|PATCH /api/v1/terms/:id`
- `POST /api/v1/terms/:id/activate`
- `POST /api/v1/terms/:id/close`
- `POST /api/v1/terms/:id/archive`
- `GET|POST /api/v1/class-levels`
- `PATCH /api/v1/class-levels/:id`
- `POST /api/v1/class-levels/:id/archive`
- `GET|POST /api/v1/streams`
- `PATCH /api/v1/streams/:id`
- `POST /api/v1/streams/:id/archive`
- `GET|POST /api/v1/subjects`
- `GET|PATCH /api/v1/subjects/:id`
- `POST /api/v1/subjects/:id/archive`
- `GET|POST /api/v1/grading-scales`
- `GET|PATCH /api/v1/grading-scales/:id`
- `POST /api/v1/grading-scales/:id/activate`
- `POST /api/v1/grading-scales/:id/archive`
- `GET|POST /api/v1/assessment-configurations`
- `PATCH /api/v1/assessment-configurations/:id`
- `POST /api/v1/assessment-configurations/:id/activate`
- `POST /api/v1/assessment-configurations/:id/archive`

People:

- `GET|POST /api/v1/guardians`
- `PATCH /api/v1/guardians/:id`
- `GET /api/v1/students`
- `POST /api/v1/students/admissions`
- `GET|PATCH /api/v1/students/:id`
- `POST /api/v1/students/:id/archive`

Attendance:

- `GET /api/v1/attendance`
- `GET /api/v1/attendance/summary`
- `POST /api/v1/attendance/bulk`
- `POST /api/v1/attendance/:id/correct`

Finance:

- `GET|POST /api/v1/finance/fee-structures`
- `PATCH /api/v1/finance/fee-structures/:id`
- `POST /api/v1/finance/fee-assignments`
- `POST /api/v1/finance/charges`
- `GET /api/v1/finance/accounts`
- `GET /api/v1/finance/students/:studentId/statement`
- `POST /api/v1/finance/payments`
- `GET /api/v1/finance/receipts`
- `POST /api/v1/finance/discounts`
- `POST /api/v1/finance/waivers`
- `POST /api/v1/finance/adjustments`
- `GET /api/v1/finance/dashboard`
- `GET /api/v1/finance/reports`

Assessments and marks:

- `GET|POST /api/v1/teaching-assignments`
- `GET|POST /api/v1/assessment-definitions`
- `PATCH /api/v1/assessment-definitions/:id`
- `GET /api/v1/marks`
- `POST /api/v1/marks/bulk`
- `POST /api/v1/marks/submit`
- `POST /api/v1/marks/:id/correct`

Results, report cards, and progression:

- `GET /api/v1/results`
- `POST /api/v1/results/process`
- `POST /api/v1/results/:id/submit`
- `POST /api/v1/results/:id/review`
- `POST /api/v1/results/:id/approve`
- `POST /api/v1/results/:id/release`
- `POST /api/v1/report-cards/:id/generate`
- `POST /api/v1/promotions/execute`
- `GET /api/v1/academic-history`
- `GET /api/v1/academic-analytics`

Platform operations:

- `GET /api/v1/platform/dashboard`
- `GET /api/v1/platform/reports/:type`
- `GET /api/v1/platform/reports/:type/export?format=csv|excel`
- `GET|PATCH /api/v1/platform/config`
- `GET /api/v1/platform/audit`
- `GET /api/v1/platform/user-activity`
- `GET /api/v1/platform/events`
- `GET /api/v1/platform/health`
- `GET|POST /api/v1/platform/backups`
- `POST /api/v1/platform/restores`
- `GET /api/v1/platform/config/export`
- `POST /api/v1/platform/config/import`
- `GET /api/v1/platform/validation`
- `POST /api/v1/platform/rollover/preview`

## Release Candidate Operations

Milestone 10 prepares the app as `1.0.0-rc1`. The v1.0 feature set, API contracts, database schema and RBAC capabilities are frozen.

Release scripts:

```bash
npm run seed:demo
npm run backup:create --workspace apps/api -- --out ./backups/ssms-backup.json
npm run backup:verify
npm run restore:verify
```

Operational documents:

- [Deployment Guide](./docs/DEPLOYMENT_GUIDE.md)
- [Backup & Recovery Guide](./docs/BACKUP_RECOVERY_GUIDE.md)
- [Production Operations Guide](./docs/PRODUCTION_OPERATIONS_GUIDE.md)
- [Environment Variables Guide](./docs/ENVIRONMENT_VARIABLES_GUIDE.md)
- [API Reference](./docs/API_REFERENCE.md)
- [Installation Guide](./docs/INSTALLATION_GUIDE.md)

## School And Academic Setup

- One school per deployment, with `schoolId` retained on related records for future multi-school migration.
- School profile stores validated logo/stamp URLs, currency, local location hierarchy, receipt settings, grading/report-card settings, and academic settings.
- Academic years support `planned`, `active`, `closed`, and `archived`; only one year can be active per school.
- Terms must sit inside their academic year, cannot overlap, and allow only one active term per academic year.
- Class levels initialize Senior 1 to Senior 4 only.
- Streams, subjects, grading scales, and assessment configurations are archived instead of deleted.
- Receipt and report-card settings are configuration only; no receipts or report cards are generated in this milestone.

## Student Admissions And Records

- Student admissions create a school-scoped student record with admission number, demographics, current class level, current stream, and at least one guardian.
- Guardians are school-scoped records and may be created separately or inline during admission.
- Admission numbers are unique per school.
- Class and stream references are validated against the same school, and the stream must belong to the selected class level.
- Students can be listed, viewed, updated, and archived. Deletion is intentionally not exposed.
- This milestone stores only the current student placement. Enrollment history, promotions, fees, attendance, marks, and report-card generation remain separate future milestones.

## Attendance Management

- Daily attendance is recorded per student, school, class level, stream, and date.
- Supported statuses are `present`, `absent`, `late`, `excused`, and `sick`.
- Bulk marking allows a teacher or administrator to submit a class/stream register in one request.
- One attendance record is stored per student per school day; repeat bulk marking updates that daily record.
- Corrections are handled through a separate endpoint, require `attendance:correct`, store a correction reason, and append correction history.
- Summaries return daily or term-level totals and attendance percentages. `present` and `late` count as attended for percentage calculations.
- Attendance screens include daily register, summaries, and correction workflow pages.

## Student Fees And Payments

- Fee structures support academic year, optional term, class level, effective dates, required fees, optional fees, one-time fees, recurring fees, and custom school charges.
- Every admitted student receives a student fee account automatically.
- Student balances are derived from append-only ledger entries; balances are not stored as independent mutable fields.
- Ledger entries cover opening balances, charges, payments, discounts, waivers, and adjustments.
- Payments support cash, bank, mobile money, scholarship, and adjustment methods.
- Partial payments and multiple installments are supported. Overpayments are rejected.
- Receipts are generated from school receipt settings, unique per school, immutable after issue, and never reused.
- Discounts support percentage or fixed amounts with staff child, scholarship, and special approval reasons.
- Waivers support partial and full waivers with approval reference and reason.
- Finance dashboards and reports return data only: collections, outstanding balances, student statements, collection data, and fee ledgers.
- Full accounting, refunds, PDF receipts, PDF statements, bank reconciliation, invoicing, tax handling, and external payment integrations are excluded.

## Assessments, Marks And Grading

- Assessment definitions connect academic year, term, class, stream, subject, assessment configuration, and grading scale.
- Teaching assignments gate teacher marks entry by subject, class, stream, term, and academic year.
- Bulk marks entry supports draft and submitted marks.
- Raw component marks are preserved on every mark record.
- Calculated totals, grades, remarks, component weights, assessment-configuration snapshot, and grading-scale snapshot are stored so calculations are reproducible from the configuration used at entry time.
- Raw scores are validated against configured component maximum scores.
- Missing, absent, and exempt component statuses are supported.
- Marks corrections preserve before/after component marks and calculation history with reason and actor.
- Final result approval, report-card generation, promotion, and academic analytics are handled in the results module. PDF export and student-facing result publication remain excluded.

## Results, Report Cards And Progression

- Submitted marks are processed into student results with subject marks, totals, averages, optional GPA, configurable ranking, pass/fail status, and promotion eligibility.
- Results move through draft, submitted, reviewed, approved, and released states.
- Report cards are generated only after release and store immutable snapshots of the school branding, student profile, attendance, comments, grading scale, assessment configuration, and subject results used at that time.
- Released results cannot be edited directly or reprocessed back into draft.
- Promotions create promotion and enrollment records for the next academic year without altering historical results.
- Academic analytics return class averages, pass rates, subject performance, top students, students at risk, and aggregated teacher performance summaries.

## Reporting And Platform Operations

- Executive dashboards expose role-specific operational focus text and KPIs for enrollment, attendance, collections, outstanding balances, pass rates, released results, promotions, and recent activity.
- Reports support student enrollment, attendance, finance, academic performance, promotion, and audit activity with server-side filtering, pagination, and sorting.
- Exports support CSV and Excel-compatible XML workbooks. PDF generation remains limited to report-card workflows.
- Platform configuration covers feature flags, maintenance mode, and operational settings such as backup retention and export limits.
- Audit search, user activity history, operational events, and health status are exposed through protected administration endpoints.
- Backup initiation records local backup requests and history. Executable backup, restore, backup verification, and restore verification scripts are available for authorized operators.
- Rollover previews and data validation utilities assist administrators without mutating academic records.

## Super Admin Bootstrap

Set temporary bootstrap variables, then run:

```bash
npm run seed:super-admin --workspace apps/api
```

Required variables:

- `BOOTSTRAP_SCHOOL_NAME`
- `BOOTSTRAP_SCHOOL_CODE`
- `BOOTSTRAP_ADMIN_NAME`
- `BOOTSTRAP_ADMIN_EMAIL`
- `BOOTSTRAP_ADMIN_PASSWORD`

Remove all `BOOTSTRAP_*` variables after confirming administrator access.

## Environment Variables

API:

- `NODE_ENV`
- `PORT`
- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_TTL`
- `JWT_REFRESH_TTL`
- `COOKIE_NAME`
- `COOKIE_SECURE`
- `COOKIE_SAME_SITE`
- `PASSWORD_MIN_LENGTH`
- `CLIENT_URL`
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX`
- `DEFAULT_CURRENCY`

Web:

- `VITE_API_URL`

## Commands

```bash
npm install
npm run lint
npm run test
npm run build
npm run audit:prod
```

## Routing Dependency

Milestone 2 originally used React Router 7, but npm audit reported a high-severity advisory for the available React Router 7 range. The frontend now uses `react-router@8.3.0` in declarative routing mode. Because React Router 8 requires Node `>=22.22.0` and React/React DOM `>=19.2.7`, the web app uses React and React DOM `19.2.7`.

## Current Limitations

- No public registration.
- No email delivery or password-reset email.
- No MFA, social login, phone login, or deployment.
- Staff profile expansion, full accounting, refunds, public student result publication, alumni management, transcript export, cloud backup integrations, automated restore execution, file uploads, email, deployment, and native mobile apps remain excluded.

## Security Status

Production and full npm audits pass with zero high or critical vulnerabilities.
