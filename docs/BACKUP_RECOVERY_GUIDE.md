# Backup & Recovery Guide - v1.0 RC1

## Backup Command

Create a JSON database backup:

```bash
npm run backup:create --workspace apps/api -- --out ./backups/ssms-backup.json
```

Verify backup mechanics:

```bash
npm run backup:verify
```

## Restore Command

Dry-run a restore file:

```bash
NODE_ENV=test node apps/api/src/scripts/restore-database.js --file ./backups/ssms-backup.json --dry-run
```

Production restore requires explicit acknowledgement:

```bash
RESTORE_CONFIRM=I_UNDERSTAND_DATA_WILL_BE_REPLACED node apps/api/src/scripts/restore-database.js --file ./backups/ssms-backup.json
```

Verify restore mechanics:

```bash
npm run restore:verify
```

## Recommended Frequency

- Pilot: daily backups, retained for at least 14 days.
- Production term periods: daily backups, retained for at least 30 days.
- Examination/result periods: backup before result processing, before release, and after promotion.
- Before deployments: backup immediately before deploying API/database-affecting changes.

## Restore Verification Checklist

1. Confirm the selected backup date and school owner approval.
2. Confirm the application is in maintenance mode.
3. Run restore dry-run verification.
4. Run restore in a staging database first when practical.
5. Restore production only after written approval.
6. Verify login, dashboard, student records, finance balances, attendance and reports.
7. Record the restore event in the operational log.

## Disaster Recovery Procedure

1. Assess whether the issue is application failure, database failure, data corruption or credential compromise.
2. Preserve current logs and the current database state before making changes.
3. Restore service from the latest verified deployment artifact.
4. Restore database from the latest approved backup only when required.
5. Rotate compromised secrets when relevant.
6. Communicate status to school leadership and record decisions.
