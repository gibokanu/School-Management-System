# Implementation Status

## Milestone

Milestone 3 - School Setup and Academic Structure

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

## Setup Domain Architecture

- `apps/api/src/modules/setup`: school routes, controller, service, validation schema, and policy.
- `apps/api/src/modules/academics`: academic routes, controllers, services, models, validation schemas, and policies.
- Controllers remain thin and delegate business rules to services.
- Frontend setup screens are implemented through `AdminSetupPage` and `admin-config.js` with shared loading, empty, error, retry, success, and responsive record-card states.

## Database Models And Indexes

- `School`: normalized code uniqueness, status/code lookup, receipt/report-card/grading/academic settings.
- `AcademicYear`: unique name per school; unique active academic year per school.
- `Term`: unique name and order per academic year; unique active term per academic year.
- `ClassLevel`: unique code and order per school.
- `Stream`: unique code and name per class level.
- `Subject`: unique code per school.
- `GradingScale`: default grading-scale lookup per school.
- `AssessmentConfiguration`: school/scope/default lookup.

## Status Rules

- Academic years: `planned`, `active`, `closed`, `archived`.
- Terms: `planned`, `active`, `closed`, `archived`.
- Active academic years cannot be archived directly.
- Terms must fall within academic-year dates and cannot overlap within the same academic year.
- Class levels, streams, subjects, grading scales, and assessment configurations are archived, not deleted.

## Quality Gate Results

- `npx prettier --check . --ignore-path .gitignore`: passed.
- `npm run lint`: passed for API, web, and shared workspaces.
- `npm run test`: passed with 46 tests across API, web, and shared workspaces.
- `npm run build`: passed for API import check, Vite production build, and shared package build check.
- API import check: passed.
- API startup check: passed against an in-memory MongoDB instance.
- `npm audit --omit=dev --audit-level=high`: passed with 0 vulnerabilities.
- `npm audit --audit-level=high`: passed with 0 vulnerabilities.

## Scope Guard

No students, guardians, staff profiles beyond users, teacher assignments, enrollment, attendance records, fee structures, student fee accounts, payments, receipts, assessment/marks records, result workflow, report-card generation, promotion, PDF/Excel exports, file uploads, email, deployment, or real dashboards were implemented.

## Next Task

Milestone 4 should implement people foundations: staff profile details if required, student admissions, student records, and guardians.
