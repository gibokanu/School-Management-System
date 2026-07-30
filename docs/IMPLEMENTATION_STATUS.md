# Implementation Status

## Milestone

Milestone 6 - Student Fees and Payments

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
- `Payment`: school/date and student lookup; posted-only immutable payment records.
- `Receipt`: unique receipt number per school and unique receipt per payment.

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
- Receipt numbers are unique, immutable, and generated from `School.receiptSettings`.
- Payments, discounts, waivers, and credit adjustments cannot exceed the outstanding balance.
- Ledger entries are append-only; no update/delete routes are exposed.

## Quality Gate Results

- `npx prettier --check . --ignore-path .gitignore`: passed.
- `npm run lint`: passed for API, web, and shared workspaces.
- `npm run test`: passed with 73 tests across API, web, and shared workspaces.
- `npm run build`: passed for API import check, Vite production build, and shared package build check.
- API import check: passed.
- API startup check: passed against an in-memory MongoDB instance.
- `npm audit --omit=dev --audit-level=high`: passed with 0 vulnerabilities.
- `npm audit --audit-level=high`: passed with 0 vulnerabilities.

## Scope Guard

No staff profiles beyond users, teacher assignments, enrollment history, full accounting, refunds, assessments, marks, result workflow, report-card generation, promotion, PDF/Excel exports, file uploads, email, deployment, or non-finance dashboard widgets were implemented.

## Next Task

Milestone 7 should implement assessments, marks entry, result approval workflow, and report-card data foundations without PDF generation unless explicitly approved.
