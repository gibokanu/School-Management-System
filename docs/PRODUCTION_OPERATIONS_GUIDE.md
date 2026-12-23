# Production Operations Guide - v1.0 RC1

## Monitoring

External uptime monitoring should check:

- `GET /api/v1/health` for API liveness.
- `GET /api/v1/readiness` for API plus database readiness.

Structured JSON logs include timestamps, levels and event names. Forward stdout/stderr to the hosting provider's log system.

## Operational Events

Use Platform Operations to review:

- Audit activity
- User activity history
- Operational event logs
- System health
- Backup history

## Maintenance Mode

Use maintenance mode during deployments, restores or planned downtime. Communicate the window to school leadership before enabling it.

## Incident Notes

For every incident record:

- Date and time
- Affected users
- Impacted workflows
- Actions taken
- Backup/restore decisions
- Follow-up owner
