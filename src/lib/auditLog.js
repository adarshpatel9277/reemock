/**
 * Non-blocking audit trail helper for Admin Pro actions (#15).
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
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      summary: String(summary).slice(0, 500),
      metadata: metadata || {},
    });
  } catch {
    // Never fail primary Admin operation if audit_logs migration hasn't run yet
  }
}
