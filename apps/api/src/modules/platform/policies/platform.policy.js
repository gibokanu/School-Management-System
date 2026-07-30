import { CAPABILITIES } from '@ssms/shared';

export const platformPolicies = Object.freeze({
  dashboard: CAPABILITIES.DASHBOARD_VIEW,
  reportRead: CAPABILITIES.REPORT_READ,
  reportExport: CAPABILITIES.REPORT_EXPORT,
  admin: CAPABILITIES.PLATFORM_ADMIN,
  backup: CAPABILITIES.BACKUP_MANAGE,
  operations: CAPABILITIES.OPERATIONS_VIEW,
  audit: CAPABILITIES.AUDIT_LOG_VIEW,
});
