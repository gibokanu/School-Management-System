# Implementation Status

## Milestone

Milestone 9 - Reporting, Administration and Platform Operations

## Completed Items

- School profile API and role-aware frontend administration page.
- Academic-year, term, class-level, stream, subject, grading-scale, and assessment-configuration APIs.
- Senior 1 to Senior 4 class-level initialization.
- Receipt-number settings with deterministic preview foundation.
- Report-card settings foundation with pilot-confirmation notice.
- Setup-readiness dashboard placeholders only.
- Role-aware administration navigation and capability-aware route protection.
- Audit events for school, academic-year, term, class-level, stream, subject, grading-scale, assessment-configuration, receipt-settings, and report-card-settings changes.
- Backend validation and service rules for date ranges, term containment, overlap prevention, default uniqueness, grading bands, assessment weights, and archive-only lifecycle.
- Guardian records with school-scoped phone uniqueness.
- Student admission API requiring at least one guardian.
- Student record list, detail, update, and archive lifecycle API.
- Student admissions and student records frontend routes with capability-aware navigation.
- Audit events for guardian create/update, student admission, student update, and student archive.
- Backend validation for admission numbers, guardian details, class/stream references, and school isolation.
- Daily attendance register API for class and stream attendance.
- Bulk attendance marking with `present`, `absent`, `late`, `excused`, and `sick` statuses.
- Attendance correction workflow with reason capture and correction history.
- Daily and term-level attendance summary percentages.
- Role-aware attendance register, summary, and correction frontend screens.
- Audit events for bulk attendance marking and attendance corrections.
- Fee structures for academic year, optional term, class level, effective dates, required/optional fee items, one-time fees, recurring fees, and custom charge categories.
- Automatic student fee account creation during admission.
- Append-only student fee ledger for opening balances, charges, payments, discounts, waivers, and adjustments.
- Payment posting with cash, bank, mobile money, scholarship, and adjustment methods.
- Immutable school-scoped receipt generation from configured receipt settings.
- Discount, waiver, and adjustment workflows with approval/reason metadata and audit logs.
- Finance dashboard, student statement, collection data, outstanding balances, and fee ledger data reports.
- Role-aware finance dashboard, fee structure, fee account, payment, and receipt frontend screens.
- Teaching assignments for teacher subject/class/stream checks.
- Assessment definitions linked to academic year, term, class, stream, subject, assessment configuration, and grading scale.
- Bulk marks entry with draft and submitted statuses.
- Raw component marks with missing, absent, and exempt handling.
- Validation against configured component maximum scores.
- Weighted totals, subject grades, and remarks using configured assessment weights and grading scales.
- Reproducible calculation snapshots for assessment configuration and grading scale at marks entry time.
- Marks correction history with before/after raw marks and calculated values.
- Role-aware marks entry, review, correction, and academic administration frontend screens.
- Audit events for teaching assignments, assessment definitions, marks save, marks submit, and marks corrections.
- Result processing from submitted mark records with subject results, totals, averages, optional GPA, ranking, pass/fail status, and promotion eligibility.
- Staged result workflow covering draft, submitted, reviewed, approved, and released states.
- Report-card data snapshots with school branding settings, student profile, subject component marks, final marks, grades, remarks, comments, attendance summary, and promotion decision.
- Immutable academic-history records for released report-card snapshots.
- Promotion execution that creates promotion records and new enrollment records without rewriting historical student results.
- Academic analytics for class averages, pass rates, subject performance, students at risk, top students, and aggregated teacher performance summaries.
- Role-aware results workflow, report cards, academic progression, and academic analytics frontend screens.
- Audit events for result submission, review, approval, release, report-card generation, and promotion execution.
- Role-specific executive dashboard KPIs for enrollment, attendance, collections, outstanding balances, pass rates, released results, promotions, and recent activity.
- Configurable report APIs for student enrollment, attendance, finance, academic performance, promotion, and audit activity.
- CSV and Excel-compatible export endpoints for operational reports.
- Platform configuration management for feature flags, maintenance mode, backup retention, cache TTL, and export row limits.
- Audit search, user activity history, operational event logs, and system health dashboard.
- Backup request initiation, backup history, restore workflow placeholder, configuration export/import, data validation utilities, and rollover preview.
- Role-aware operational dashboard, reporting center, and platform operations frontend screens.
- Milestone 10 release hardening: executable JSON backup/restore utilities, backup and restore verification scripts, realistic South Sudan demo data seed, payment idempotency, default executive dashboard, attendance/marks draft preservation, startup diagnostics, release documentation, and v1.0 RC1 changelog.

## Setup Domain Architecture

- `apps/api/src/modules/setup`: school routes, controller, service, validation schema, and policy.
- `apps/api/src/modules/academics`: academic routes, controllers, services, models, validation schemas, and policies.
- Controllers remain thin and delegate business rules to services.
- Frontend setup screens are implemented through `AdminSetupPage` and `admin-config.js` with shared loading, empty, error, retry, success, and responsive record-card states.
- `apps/api/src/modules/people`: guardian/student routes, controllers, services, models, validation schemas, and policies.
- People controllers remain thin and delegate admission, reference, and lifecycle rules to services.
- Frontend people screens use `StudentAdmissionsPage` and `StudentRecordsPage` with protected routes and role-aware navigation.
- `apps/api/src/modules/attendance`: routes, controller, service, model, validation schema, and policy.
- Attendance controllers remain thin and delegate register validation, correction history, and summary calculations to services.
- Frontend attendance screens use `AttendanceRegisterPage`, `AttendanceSummaryPage`, and `AttendanceCorrectionsPage`.
- `apps/api/src/modules/fees`: finance routes, controller, service, models, validation schema, and policy.
- Finance controllers remain thin and delegate ledger, receipt sequencing, overpayment, waiver, adjustment, and reporting rules to services.
- Frontend finance screens use `FinanceDashboardPage`, `FeeStructuresPage`, `FeeAccountsPage`, and `PaymentsPage`.
- `apps/api/src/modules/assessments`: teaching assignment, assessment definition, marks routes, controller, service, models, validation schema, and policy.
- Assessment controllers remain thin and delegate assignment checks, raw-mark validation, calculations, grading, submissions, and corrections to services.
- Frontend assessment screens use `AssessmentDefinitionsPage`, `MarksEntryPage`, `MarksReviewPage`, and `MarksCorrectionsPage`.
- `apps/api/src/modules/reports`: result workflow, report-card, promotion, academic-history, and analytics routes, controller, service, models, validation schema, and policy.
- Report controllers remain thin and delegate released-result locks, workflow transitions, immutable snapshots, promotion records, and analytics to services.
- Frontend report screens use `ResultsWorkflowPage`, `ReportCardsPage`, `AcademicProgressionPage`, and `AcademicAnalyticsPage`.
- `apps/api/src/modules/platform`: platform dashboard, reporting, export, admin configuration, audit search, events, health, backup, restore placeholder, validation, and rollover routes, controller, service, models, validation schema, and policy.
- Platform controllers remain thin and delegate reporting aggregation, export serialization, backup records, validation, and rollover preview logic to services.
- Frontend platform screens use `OperationalDashboardPage`, `ReportingCenterPage`, and `PlatformAdminPage`.
- Release scripts live in `apps/api/src/scripts`: `seed-demo-data.js`, `backup-database.js`, `restore-database.js`, `verify-backup.js`, and `verify-restore.js`.

## Database Models And Indexes

- `School`: normalized code uniqueness, status/code lookup, receipt/report-card/grading/academic settings.
- `AcademicYear`: unique name per school; unique active academic year per school.
- `Term`: unique name and order per academic year; unique active term per academic year.
- `ClassLevel`: unique code and order per school.
- `Stream`: unique code and name per class level.
- `Subject`: unique code per school.
- `GradingScale`: default grading-scale lookup per school.
- `AssessmentConfiguration`: school/scope/default lookup.
- `Guardian`: unique phone per school; school/name/status lookup.
- `Student`: unique admission number per school; school/name lookup; school/class/stream/status lookup.
- `AttendanceRecord`: unique student attendance per school day; school/date/class/stream lookup; school/term/student lookup.
- `FeeStructure`: unique school/year/term/class/name structure; school/status/effective-date lookup.
- `StudentFeeAccount`: unique fee account per student per school.
- `FeeLedgerEntry`: school/student/date lookup; school/term/type lookup; append-only balance source.
- `Payment`: school/date and student lookup; idempotency key uniqueness per school; posted-only immutable payment records.
- `Receipt`: unique receipt number per school and unique receipt per payment.
- `TeachingAssignment`: unique teacher/year/term/class/stream/subject assignment.
- `AssessmentDefinition`: unique school/year/term/class/subject/name assessment definition.
- `MarkRecord`: unique student mark per assessment definition; school/subject/class/stream/status lookup.
- `StudentResult`: unique result per student/year/term; school/class/stream/term/status lookup.
- `ReportCard`: unique immutable report-card snapshot per student result.
- `AcademicHistory`: unique immutable academic snapshot per student/year/term.
- `PromotionRecord`: unique promotion decision per student result.
- `EnrollmentRecord`: academic progression record for promoted, repeated, or conditionally promoted students.
- `BackupRecord`: school-scoped backup requests, backup history, and restore placeholders.
- `OperationalEvent`: school-scoped operational event log for monitoring and administrative activity.

## Status Rules

- Academic years: `planned`, `active`, `closed`, `archived`.
- Terms: `planned`, `active`, `closed`, `archived`.
- Active academic years cannot be archived directly.
- Terms must fall within academic-year dates and cannot overlap within the same academic year.
- Class levels, streams, subjects, grading scales, and assessment configurations are archived, not deleted.
- Students are archived, not deleted.
- Admissions require at least one existing or inline-created guardian.
- Student class and stream references must belong to the same school, and stream must belong to the selected class level.
- Attendance records support `present`, `absent`, `late`, `excused`, and `sick`.
- Bulk attendance records must target active students in the selected class and stream.
- Corrections never overwrite history; each correction appends a dated reason and actor.
- Daily and term attendance percentages count `present` and `late` as attended.
- Fee accounts are created automatically when a student is admitted.
- Student balances are derived from ledger debit minus credit totals.
- No posted payment update route is exposed.
- Payment creation accepts `Idempotency-Key`; repeated retries return the original payment and receipt without issuing duplicates.
- Receipt numbers are unique, immutable, and generated from `School.receiptSettings`.
- Payments, discounts, waivers, and credit adjustments cannot exceed the outstanding balance.
- Ledger entries are append-only; no update/delete routes are exposed.
- Teachers can enter marks only for assigned subject/class/stream contexts unless they have assignment management authority.
- Raw marks are preserved; calculated totals and grades are reproducible from stored assessment configuration and grading scale snapshots.
- Raw marks cannot exceed the configured component maximum score.
- Submitted marks are changed only through the correction workflow.
- Results move through draft, submitted, reviewed, approved, and released states.
- Report cards can be generated only for released results.
- Released results cannot be processed back into draft; future changes require an amendment workflow.
- Generated report cards preserve the exact grading-scale and assessment-configuration snapshots used by the source marks.
- Promotion creates new promotion and enrollment records without altering historical results.
- Student-facing result visibility, alumni management, transcript export, and PDF export are excluded.
- Operational reports use server-side filters, pagination, sorting, and school scoping.
- CSV and Excel exports reuse the same filtered report dataset.
- Backup initiation records a request; executable backup and restore scripts are available for authorized operators.
- Restore API requests remain approval placeholders, while script-based restore execution is documented and protected by explicit confirmation in production.
- Rollover previews are read-only and do not create academic records.
- Attendance and marks entry preserve local drafts on the device and show retry/recovery messaging after failed saves.

## Quality Gate Results

- `npx prettier --check . --ignore-path .gitignore`: passed.
- `npm run lint`: passed for API, web, and shared workspaces.
- `npm run test`: passed with 104 tests across API, web, and shared workspaces.
- `npm run build`: passed for API import check, Vite production build, and shared package build check.
- API import check: passed.
- API startup check: passed against an in-memory MongoDB instance.
- `npm audit --omit=dev --audit-level=high`: passed with 0 vulnerabilities.
- `npm audit --audit-level=high`: passed with 0 vulnerabilities.

## Scope Guard

No staff profiles beyond users, full accounting, refunds, public student result portal, alumni management, transcript export, cloud backup provider integration, hosted automated restore, file uploads, email, or native mobile apps were implemented.

## Next Task

After Milestone 10, the next task should tag `v1.0.0-rc1`, deploy a staging environment, run pilot acceptance testing with one school, and accept only critical release-candidate fixes before the first pilot deployment.
