# Secondary School Management System

MVP 1 foundation for a South Sudan secondary school management system.

## Frozen Implementation Baseline

- `Secondary_School_Management_System_MVP_Planning_v1.0`
- `Secondary_School_Management_System_Software_Design_Specification_v1.2_Final`
- `Secondary_School_Management_System_UI_Prototype_Guide_v1.1_Final`

Do not modify the frozen planning documents.

## Architecture Summary

- `apps/web`: React 19 + Vite frontend with React Router 8, session context, protected routes, login, logout, forced password change, and placeholder dashboard.
- `apps/api`: Express + Mongoose API with authentication, refresh-token rotation, user-management foundation, RBAC middleware, auth auditing, and health/readiness routes.
- `packages/shared`: Canonical roles, capabilities, role-capability mapping, validation helpers, and response envelope schemas.
- `docs`: Implementation status.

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

`super_admin`, `school_admin`, `headteacher`, `registrar`, `bursar_cashier`, `academic_admin`, `teacher`, `class_teacher`.

Capabilities include:

`user:create`, `user:read`, `user:update`, `user:disable`, `role:assign`, `school:read`, `school:update`, `student:create`, `student:update`, `attendance:record`, `payment:record`, `payment:void`, `result:submit`, `result:approve`, `result:reopen`, `report-card:generate`, `promotion:commit`, `audit-log:view`.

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

Milestone 2 originally used React Router 7, but npm audit reported a high-severity advisory for the available React Router 7 range. The frontend now uses `react-router@8.3.0` in declarative routing mode. Because React Router 8 requires Node `>=22.22.0` and React/React DOM `>=19.2.7`, the web app uses React and React DOM `19.2.8`.

## Current Limitations

- No public registration.
- No email delivery or password-reset email.
- No MFA, social login, phone login, or deployment.
- School academic setup, students, guardians, attendance, fees, assessments, report cards, promotion, PDF/Excel exports, and real dashboards remain excluded.

## Security Status

Production and full npm audits pass with zero high or critical vulnerabilities.
