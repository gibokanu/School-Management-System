# Secondary School Management System v1.0 RC1 Release Notes

## Release

Version: `1.0.0-rc1`

This release candidate freezes the MVP 1 feature set and prepares the application for controlled pilot deployment.

## Included Scope

- School setup, academic years, terms, Senior 1 to Senior 4, classes and streams.
- Student admissions, guardians, teachers/staff user access and records.
- Attendance registers, correction workflow and summaries.
- Fee structures, student accounts, payments, immutable receipts and finance reporting data.
- Assessment definitions, marks entry, grading and correction history.
- Result workflow, report-card data/print views and promotion history.
- Executive dashboards, reporting, CSV/Excel export, audit search and platform operations.
- Production hardening for deployment, backup/restore, demo data, payment idempotency and offline drafts.

## Known Issues

- Report-card PDF generation remains limited to existing report-card output capability and is not expanded beyond MVP rules.
- Full offline-first sync is not implemented; v1.0 provides local draft preservation for attendance and marks only.
- Restore execution is script-based and must be run by an authorized operator.
- Parent portal, SMS, online payments, payroll and native mobile apps are outside v1.0.

## Upgrade Notes

Run the full quality gate suite and verify health/readiness endpoints after deployment. Seed demo data only in staging or demonstration environments.
