# Implementation Status

## Milestone

Milestone 2 - Authentication, Sessions, Users, RBAC, and Auth Auditing

## Completed Items

- React Router replaced the Milestone 1 temporary local router.
- React Router 7 was replaced with `react-router@8.3.0` to resolve the high-severity npm audit blocker without an exception.
- Backend auth routes implemented for login, refresh, logout, logout-all, me, and change-password.
- Refresh tokens are hashed, revocable, rotated, family-tracked, and expiry-indexed.
- User-management foundation routes implemented with soft status controls.
- Canonical role-capability mapping added to `packages/shared`.
- RBAC authorization middleware records denied authorization attempts.
- Auth and user-management audit actions implemented with redaction.
- Secure one-time super-admin bootstrap script added.
- Frontend AuthProvider, login form, session restoration, protected routes, unauthorized route, logout, logout-all, and forced-password-change flow added.
- API client sends credentials, attaches access tokens, coordinates a single refresh request, retries once, and clears session on refresh failure.
- Environment examples expanded for token, cookie, password, and bootstrap settings.
- MongoDB indexes updated for School, User, RefreshToken, and AuditLog.

## Routing Migration

- Removed `react-router-dom`.
- Installed `react-router@8.3.0`.
- Migrated imports from `react-router-dom` to `react-router`.
- No imports from `react-router/dom` are required for this declarative Vite app because `BrowserRouter`, `Routes`, `Route`, `Navigate`, `Outlet`, `Link`, `useLocation`, and `useNavigate` are exported by `react-router`.
- No React Router framework mode, RSC APIs, or unstable APIs are used.

## Dependency Compatibility

- Previous routing stack: `react-router-dom@7.18.2` with `react-router@7.18.2`.
- New routing stack: `react-router@8.3.0`.
- Previous React baseline: `react@18.3.1`, `react-dom@18.3.1`.
- New React baseline: `react@19.2.8`, `react-dom@19.2.8`.
- Node baseline updated from `>=22.0.0` to `>=22.22.0`.

## Database Indexes

- `School`: unique normalized code; status/code lookup.
- `User`: unique normalized email; school-role-status; school-status.
- `RefreshToken`: unique token identifier; token hash; token family; active user sessions; TTL expiry cleanup.
- `AuditLog`: school/action/date; actor/date; action/date.

## Quality Gate Results

- `npx prettier --check . --ignore-path .gitignore`: passed.
- `npm run lint`: passed with zero errors.
- `npm run test`: passed across API, web, and shared workspaces.
- `npm run build`: passed across API, web, and shared workspaces.
- API tests required permission to open Supertest local listeners and run MongoDB Memory Server.
- API development and test start/import checks passed.
- `npm audit --omit=dev --audit-level=high`: passed with 0 vulnerabilities.
- `npm audit --audit-level=high`: passed with 0 vulnerabilities.

## Security Notes

- Passwords, password hashes, access tokens, refresh tokens, and token hashes are redacted from audit summaries.
- Access tokens are not stored in localStorage.
- Refresh tokens are stored in HTTP-only cookies for browser use and as SHA-256 hashes in MongoDB.
- Cookie-backed auth mutation routes use credentialed CORS, SameSite cookies, and a production origin check.
- No public signup endpoint exists.

## Scope Guard

No academic years, terms, classes, streams, subjects, student admissions, guardians, attendance, fees, payments, assessments, marks, report cards, promotion, PDF/Excel exports, email delivery, MFA, social login, phone login, deployment, or real dashboards were implemented.

## Next Task

Begin Milestone 3 with school setup and academic configuration foundations.
