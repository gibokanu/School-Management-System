# Deployment Guide - v1.0 RC1

## Target Architecture

- React/Vite web application deployed to a static host such as Vercel, Netlify or an Nginx static server.
- Node.js/Express API deployed to Render, Railway, Fly.io, a VPS, or a managed container runtime.
- PostgreSQL 15 or newer on Neon or another managed service.
- Backups written by the API backup script to a secured filesystem path or mounted object-storage location.
- External monitoring can poll `/api/v1/health` and `/api/v1/readiness`.

## Production Environment

Use Node.js `>=22.22.0`. Configure API variables from [ENVIRONMENT_VARIABLES_GUIDE.md](./ENVIRONMENT_VARIABLES_GUIDE.md). Configure the web app with `VITE_API_URL` pointing at the public API base URL.

## Deployment Checklist

1. Confirm `npm install` succeeds on the deployment host.
2. Set all API environment variables with production secrets.
3. Set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` when web/API are on HTTPS origins.
4. Set `CLIENT_URL` to the exact production web origin.
5. Set `VITE_API_URL` to the API `/api/v1` base URL.
6. Run `npm run db:deploy --workspace apps/api` to apply database migrations, then `npm run build`.
7. Run the API startup check.
8. Verify `/api/v1/health` returns `status: ok`.
9. Verify `/api/v1/readiness` returns `status: ready` and `checks.database: true`.
10. Run a backup verification before pilot data is loaded.

## Staging Deployment

Staging must use a separate PostgreSQL database or Neon branch, separate JWT secrets, and a separate web origin. Seed staging with demo data only:

```bash
npm run seed:demo
```

## Rollback Checklist

1. Stop write traffic by enabling maintenance mode or disabling public routing.
2. Redeploy the previous known-good API and web artifacts.
3. Verify `/health` and `/readiness`.
4. Restore the last verified database backup only when data corruption is confirmed.
5. Record the rollback reason, time, operator and affected users in the operations log.

## Release Freeze

For v1.0 RC1, API contracts, database schema, RBAC capabilities and feature scope are frozen. Only critical fixes should be accepted before the first pilot deployment.
