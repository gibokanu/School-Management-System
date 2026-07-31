# CHANGELOG v1.0

## 1.0.0-rc1 - 2026-07-31

### Added

- Production deployment guide, environment guide, operations guide and installation guide.
- Backup, restore, backup verification and restore verification scripts.
- Repeatable South Sudan demo data seed for staging and demonstrations.
- Payment idempotency protection using `Idempotency-Key`.
- Attendance and marks local draft preservation with retry messaging.
- Release notes, known issues, production checklist and pilot checklist.

### Changed

- Default authenticated landing page now uses the Executive Dashboard.
- Health/readiness endpoints now include release diagnostics and MongoDB readiness status.
- API startup logs include structured startup diagnostics.

### Frozen

- API contracts, database schema, RBAC capabilities and v1.0 feature set are frozen for Release Candidate 1.

### Known Limitations

- Full offline-first sync, parent portal, SMS, online payments, payroll and native mobile apps remain outside v1.0.
