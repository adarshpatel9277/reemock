const SENSITIVE_KEY_RE = /password|token|secret|otp|cookie|jwt|authorization|api[_-]?key|service[_-]?role|utr/i;

export function redactAuditMeta(value, depth = 0) {
  if (depth > 3 || value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, 300);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactAuditMeta(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        clean[k] = '[REDACTED]';
      } else {
        clean[k] = redactAuditMeta(v, depth + 1);
      }
    }
    return clean;
  }
  return null;
}

/**
 * Non-blocking audit trail helper for Admin Pro actions (#15).
 * Redacts sensitive keys automatically before inserting into public.admin_audit_logs.
 */
export async function logAdminAction(
  db,
  { actorId, actorRole, action, entityType, entityId = null, summary, metadata = {} }
) {
  if (!db || !action || !entityType || !summary) return;

  try {
    await db.from('admin_audit_logs').insert({
      actor_id: actorId || null,
      actor_role: actorRole || null,
      action: String(action).slice(0, 100),
      entity_type: String(entityType).slice(0, 100),
      entity_id: entityId ? String(entityId).slice(0, 120) : null,
      summary: String(summary).slice(0, 500),
      metadata: redactAuditMeta(metadata) || {},
    });
  } catch {
    // Never fail primary Admin operation if audit_logs migration hasn't run yet
  }
}
