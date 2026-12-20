import { logAdminAction, redactAuditMeta } from '@/lib/auditLog';

export { redactAuditMeta };

/**
 * Fail-safe redacted security event logger backed by public.admin_audit_logs
 * (the live audit table surfaced in /admin/audit-logs).
 */
export async function logSecurityEvent(
  db,
  {
    actorId = null,
    actorRole = null,
    action,
    targetType,
    targetId = null,
    outcome = 'success',
    summary = '',
    metadata = {},
  }
) {
  if (!db || !action || !targetType) return;
  const safeSummary =
    summary || `${action} on ${targetType}${targetId ? ` (${targetId})` : ''} — ${outcome}`;
  await logAdminAction(db, {
    actorId,
    actorRole,
    action,
    entityType: targetType,
    entityId: targetId,
    summary: safeSummary,
    metadata: {
      ...(redactAuditMeta(metadata) || {}),
      outcome,
    },
  });
}
