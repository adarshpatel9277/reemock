export function hasContentAccess(activeEnrollments, { is_free, batch_id }) {
  if (is_free === true) {
    return true;
  }

  if (!activeEnrollments?.length) {
    return false;
  }

  const hasAllAccess = activeEnrollments.some(
    (enrollment) => enrollment.batches?.plan_type === 'all_access_pass'
  );
  if (hasAllAccess) {
    return true;
  }

  if (!batch_id) {
    return false;
  }

  return activeEnrollments.some((enrollment) => enrollment.batch_id === batch_id);
}

export async function getActiveEnrollments(supabase, userId) {
  if (!userId) return [];

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('user_enrollments')
    .select('id, batch_id, starts_at, expires_at, batches(id, title, plan_type, exam_id)')
    .eq('user_id', userId)
    .gt('expires_at', nowIso);

  if (error || !data) {
    return [];
  }

  return data;
}

export async function canAccessContent(supabase, userId, { is_free, batch_id }) {
  if (is_free === true) {
    return true;
  }

  if (!userId) {
    return false;
  }

  const enrollments = await getActiveEnrollments(supabase, userId);
  return hasContentAccess(enrollments, { is_free, batch_id });
}
