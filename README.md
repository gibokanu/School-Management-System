# Secondary School Management System

MVP 1 foundation for a South Sudan secondary school management system. This repository currently contains only the technical foundation requested for Milestone 1.

## Frozen Implementation Baseline

- `Secondary_School_Management_System_MVP_Planning_v1.0`
- `Secondary_School_Management_System_Software_Design_Specification_v1.2_Final`
- `Secondary_School_Management_System_UI_Prototype_Guide_v1.1_Final`

Do not modify the frozen planning documents.

## Architecture Summary

- `apps/web`: React + Vite frontend foundation.
- `apps/api`: Express + Mongoose API foundation.
- `packages/shared`: Shared roles, capabilities, currencies, statuses, validation helpers, and API response schemas.
- `docs`: Implementation status and planning artifacts.
- `scripts`: Reserved for developer utilities.

## Folder Structure

```text
apps/
  web/
  api/
packages/
  shared/
docs/
scripts/
```

## Local Setup

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
npm run dev
```

Use real secrets only in local `.env` files. Do not commit secrets.

## Environment Variables

### API

- `NODE_ENV`: `development`, `test`, or `production`.
- `PORT`: API port, for example `4000`.
- `MONGODB_URI`: MongoDB connection string.
- `JWT_ACCESS_SECRET`: JWT access-token secret.
- `JWT_REFRESH_SECRET`: JWT refresh-token secret.
- `CLIENT_URL`: allowed frontend origin for CORS.
- `RATE_LIMIT_WINDOW_MS`: rate-limit window in milliseconds.
- `RATE_LIMIT_MAX`: maximum requests per window.
- `DEFAULT_CURRENCY`: `SSP` or `USD`.

### Web

- `VITE_API_URL`: API base URL, for example `http://localhost:4000/api/v1`.

## Commands

```bash
npm run dev
npm run dev:web
npm run dev:api
npm run lint
npm run test
npm run test:web
npm run test:api
npm run build
npm run build:web
npm run audit:prod
```

## API Foundation Routes

- `GET /api/v1/health`
- `GET /api/v1/readiness`

Both routes return the standard API response envelope.

## Current Implementation Status

Milestone 1 is foundation-only. It includes workspace setup, shared constants, frontend shell, backend bootstrap, health/readiness endpoints, auth/RBAC middleware foundations, audit service foundation, architecture models, tests, linting, and build configuration.

## Milestone 1 Scope Exclusions

No business modules were implemented. Excluded from this milestone: school setup screens, academic years, terms, classes, streams, subjects, student admissions, guardians, staff management, attendance, fee structures, payments, receipts, assessments, marks, result workflow, report cards, promotion, real dashboards, PDF/Excel generation, and deployment.

## Next Recommended Milestone

Milestone 2 should implement authentication end to end: login API, refresh-token/session persistence, protected frontend auth state, logout, and role/capability checks using the shared constants.
