import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
  isStaffRole,
} from '@/lib/supabase/admin';
import { getActiveEnrollments } from '@/lib/access';
import { withTimeout } from '@/lib/async';
import {
  computeTrialStatus,
  getCategoryPassKey,
  getCoursePassKey,
} from '@/lib/pass-access';
import { getPassPlans } from '@/lib/cachedData';

export async function getActivePassPlans(dbOverride = null) {
  if (!dbOverride) {
    return getPassPlans();
  }

  try {
    const res = await withTimeout(
      dbOverride
        .from('pass_plans')
        .select(
          'id, pass_key, pass_group, title, description, target_slug, price_inr, validity_days, is_active, sort_order'
        )
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      5000,
      { data: [], error: null }
    );
    return !res?.error && Array.isArray(res?.data) ? res.data : [];
  } catch {
    return [];
  }
}

export async function resolveRequiredPassKeyForExamId(db, examId) {
  const cleanId = String(examId || '').trim();
  if (!db || !cleanId || cleanId === 'all') return null;

  try {
    const { data } = await withTimeout(
      db
        .from('exams')
        .select('id, exam_categories(slug)')
        .eq('id', cleanId)
        .maybeSingle(),
      4000,
      { data: null }
    );
    return getCategoryPassKey(data?.exam_categories?.slug);
  } catch {
    return null;
  }
}

export async function resolveRequiredPassKeyForBattle(db, examSlug) {
  const cleanSlug = String(examSlug || '').trim();
  if (!cleanSlug || cleanSlug === 'all') return null;
  if (cleanSlug.startsWith('university:')) {
    return getCoursePassKey(cleanSlug.replace(/^university:/, ''));
  }
  if (!db) return null;

  try {
    const { data } = await withTimeout(
      db
        .from('exams')
        .select('id, exam_categories(slug)')
        .eq('slug', cleanSlug)
        .maybeSingle(),
      4000,
      { data: null }
    );
    return getCategoryPassKey(data?.exam_categories?.slug);
  } catch {
    return null;
  }
}

function pickEarliestIso(a, b) {
  const msA = a ? Date.parse(a) : NaN;
  const msB = b ? Date.parse(b) : NaN;
  const validA = Number.isFinite(msA);
  const validB = Number.isFinite(msB);
  if (validA && validB) return new Date(Math.min(msA, msB)).toISOString();
  if (validA) return new Date(msA).toISOString();
  if (validB) return new Date(msB).toISOString();
  return null;
}

export async function getUserAccessState(
  supabase,
  user,
  { existingProfile = null, existingRole = null, existingEnrollments = null } = {}
) {
  if (!user?.id) {
    return {
      authenticated: false,
      isTrialActive: false,
      trialExpired: false,
      trialBannerDismissed: false,
      hoursLeft: 0,
      minutesLeft: 0,
      label: '',
      activePassKeys: [],
    };
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();
  const hasProfileRow = Boolean(existingProfile && existingProfile.id === user.id);

  const [roleSettled, passesSettled, enrollmentsSettled, profileSettled] =
    await Promise.allSettled([
      existingRole !== null
        ? Promise.resolve(existingRole)
        : hasProfileRow && existingProfile.role
          ? Promise.resolve(String(existingProfile.role).trim().toLowerCase())
          : getUserRole(db, user.id),
      withTimeout(
        db
          .from('user_passes')
          .select('pass_key')
          .eq('user_id', user.id)
          .gt('expires_at', nowIso),
        6000,
        { data: [], error: null }
      ),
      Array.isArray(existingEnrollments)
        ? Promise.resolve(existingEnrollments)
        : getActiveEnrollments(db, user.id),
      hasProfileRow &&
      ('trial_started_at' in existingProfile ||
        'trial_banner_dismissed' in existingProfile)
        ? Promise.resolve({ data: existingProfile, error: null })
        : withTimeout(
            db
              .from('profiles')
              .select('id, trial_started_at, trial_banner_dismissed')
              .eq('id', user.id)
              .maybeSingle(),
            5000,
            { data: null, error: null }
          ),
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

  const profileRow =
    profileSettled.status === 'fulfilled' && !profileSettled.value?.error
      ? profileSettled.value?.data || null
      : null;

  // Immutable one-time trial start: always pick earliest of profile.trial_started_at and auth.users.created_at.
  const trialStartIso = pickEarliestIso(
    profileRow?.trial_started_at,
    user.created_at
  );

  if (profileRow && !profileRow.trial_started_at && user.created_at) {
    // Persist trial_started_at exactly once without ever overwriting an existing timestamp.
    db.from('profiles')
      .update({ trial_started_at: user.created_at })
      .eq('id', user.id)
      .is('trial_started_at', null)
      .then(
        () => {},
        () => {}
      );
  }

  const trialStatus = computeTrialStatus(trialStartIso);

  return {
    authenticated: true,
    userId: user.id,
    isAdmin,
    hasLegacyAllAccess,
    activePassKeys,
    trialBannerDismissed: Boolean(profileRow?.trial_banner_dismissed),
    ...trialStatus,
  };
}
