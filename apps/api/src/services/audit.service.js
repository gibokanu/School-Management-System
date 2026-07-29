import { AuditLog } from '../models/AuditLog.js';

export async function recordAuditEvent(event) {
  return AuditLog.create(event);
}
