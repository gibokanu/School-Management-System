import { defineModel } from '../db/model.js';

export const AuditLog = defineModel('AuditLog', { collection: 'auditlogs' });
