import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
  isStaffRole,
} from '@/lib/supabase/admin';
import { getActiveEnrollments } from '@/lib/access';
import { withTimeout } from '@/lib/async';
import { computeTrialStatus } from '@/lib/pass-access';

export async function getUserAccessState(supabase, user) {
  if (!user?.id) {
    return {
      authenticated: false,
      isTrialActive: false,
      activePassKeys: [],
    };
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();

  const [roleSettled, passesSettled, enrollmentsSettled] =
    await Promise.allSettled([
      getUserRole(db, user.id),
      withTimeout(
        db
          .from('user_passes')
          .select('pass_key')
          .eq('user_id', user.id)
          .gt('expires_at', nowIso),
        6000,
        { data: [], error: null }
      ),
      getActiveEnrollments(db, user.id),
    ]);

  const role =
    roleSettled.status === 'fulfilled' ? roleSettled.value : null;
  const isAdmin = isStaffRole(role);

  const activePassKeys =
    passesSettled.status === 'fulfilled' &&
    !passesSettled.value?.error &&
    Array.isArray(passesSettled.value?.data)
      ? Array.from(
          new Set(
            passesSettled.value.data
              .map((row) => row?.pass_key)
              .filter(Boolean)
          )
        )
      : [];

  const activeEnrollments =
    enrollmentsSettled.status === 'fulfilled' &&
    Array.isArray(enrollmentsSettled.value)
      ? enrollmentsSettled.value
      : [];
  const hasLegacyAllAccess = activeEnrollments.some(
    (e) => e?.batches?.plan_type === 'all_access_pass'
  );

  const trialStatus = computeTrialStatus(user.created_at);

  return {
    authenticated: true,
    userId: user.id,
    isAdmin,
    hasLegacyAllAccess,
    activePassKeys,
    ...trialStatus,
  };
}
