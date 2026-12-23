# Installation Guide - v1.0 RC1

## Prerequisites

- Node.js `>=22.22.0`
- npm
- PostgreSQL 15 or newer (for example a Neon project)

## Local Setup

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
# Set DATABASE_URL and DIRECT_URL in apps/api/.env, then create the tables:
npm run db:deploy --workspace apps/api
npm run dev
```

## Initial Administrator

Set the bootstrap variables in `apps/api/.env`, then run:

```bash
npm run seed:super-admin --workspace apps/api
```

Remove bootstrap secrets after the first administrator is created.

## Demo Data

For staging/demo only. This deletes and recreates the school with code `MBHS` in the configured database:

```bash
npm run seed:demo
```

Demo accounts use the password documented by the seed output.
