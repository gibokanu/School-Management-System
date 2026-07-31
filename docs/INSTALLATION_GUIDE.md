# Installation Guide - v1.0 RC1

## Prerequisites

- Node.js `>=22.22.0`
- npm
- MongoDB database

## Local Setup

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
npm run dev
```

## Initial Administrator

Set the bootstrap variables in `apps/api/.env`, then run:

```bash
npm run seed:super-admin --workspace apps/api
```

Remove bootstrap secrets after the first administrator is created.

## Demo Data

For staging/demo only:

```bash
npm run seed:demo
```

Demo accounts use the password documented by the seed output.
