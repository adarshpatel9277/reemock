export const UNIVERSITY_ALL_PASS_KEY = 'uni:all';
export const TRIAL_DURATION_MS = 24 * 60 * 60 * 1000;

export function computeTrialStatus(createdAtIso, nowMs = Date.now()) {
  const createdMs = createdAtIso ? Date.parse(createdAtIso) : NaN;
  if (!Number.isFinite(createdMs)) {
    return {
      trialStartedAt: null,
      trialEndsAt: null,
      isTrialActive: false,
      trialExpired: true,
      msLeft: 0,
      hoursLeft: 0,
      minutesLeft: 0,
      label: 'Trial ended',
    };
  }

  const endMs = createdMs + TRIAL_DURATION_MS;
  const msLeft = Math.max(0, endMs - nowMs);
  const isTrialActive = msLeft > 0;
  const trialExpired = !isTrialActive;
  const hoursLeft = Math.floor(msLeft / (60 * 60 * 1000));
  const minutesLeft = Math.floor((msLeft % (60 * 60 * 1000)) / (60 * 1000));

  let label = 'Trial ended';
  if (isTrialActive) {
    label =
      hoursLeft >= 1
        ? `${hoursLeft}h left`
        : `${Math.max(1, Math.ceil(msLeft / (60 * 1000)))}m left`;
  }

  return {
    trialStartedAt: new Date(createdMs).toISOString(),
    trialEndsAt: new Date(endMs).toISOString(),
    isTrialActive,
    trialExpired,
    msLeft,
    hoursLeft,
    minutesLeft,
    label,
  };
}

export function canAccessTarget(accessState, requiredPassKey) {
  if (!accessState?.authenticated) {
    return { allowed: false, reason: 'login_required' };
  }
  if (accessState.isAdmin) {
    return { allowed: true, reason: 'admin' };
  }
  if (accessState.hasLegacyAllAccess) {
    return { allowed: true, reason: 'legacy_pass' };
  }
  const activeKeys = Array.isArray(accessState.activePassKeys)
    ? accessState.activePassKeys
    : [];
  if (requiredPassKey && activeKeys.includes(requiredPassKey)) {
    return { allowed: true, reason: 'pass' };
  }
  if (
    typeof requiredPassKey === 'string' &&
    requiredPassKey.startsWith('uni:') &&
    activeKeys.includes(UNIVERSITY_ALL_PASS_KEY)
  ) {
    return { allowed: true, reason: 'university_all' };
  }
  if (accessState.isTrialActive) {
    return { allowed: true, reason: 'trial' };
  }
  return { allowed: false, reason: 'pass_required' };
}

export function canAccessTargetOrAny(accessState, requiredPassKey) {
  if (requiredPassKey) {
    return canAccessTarget(accessState, requiredPassKey);
  }
  if (!accessState?.authenticated) {
    return { allowed: false, reason: 'login_required' };
  }
  if (accessState.isAdmin) return { allowed: true, reason: 'admin' };
  if (accessState.hasLegacyAllAccess) {
    return { allowed: true, reason: 'legacy_pass' };
  }
  if (
    Array.isArray(accessState.activePassKeys) &&
    accessState.activePassKeys.length > 0
  ) {
    return { allowed: true, reason: 'pass' };
  }
  if (accessState.isTrialActive) return { allowed: true, reason: 'trial' };
  return { allowed: false, reason: 'pass_required' };
}

const CATEGORY_PASS_KEY_MAP = {
  ssc: 'cat:ssc',
  police: 'cat:police',
  railways: 'cat:railways',
  railway: 'cat:railways',
  banking: 'cat:banking',
  bank: 'cat:banking',
  'upsc-state-psc': 'cat:upsc-psc',
  'upsc-psc': 'cat:upsc-psc',
  upsc: 'cat:upsc-psc',
  teaching: 'cat:teaching',
  defence: 'cat:defence',
  defense: 'cat:defence',
  'engineering-medical': 'cat:eng-med',
  'eng-med': 'cat:eng-med',
};

const COURSE_PASS_KEY_MAP = {
  ba: 'uni:ba',
  bsc: 'uni:bsc',
  bca: 'uni:bca',
  bcom: 'uni:bcom',
  bba: 'uni:bba',
};

function normalizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getCategoryPassKey(categorySlug) {
  const key = normalizeSlug(categorySlug);
  return CATEGORY_PASS_KEY_MAP[key] || null;
}

export function getCoursePassKey(courseSlug) {
  const key = normalizeSlug(courseSlug);
  return COURSE_PASS_KEY_MAP[key] || null;
}

export function formatPassExpiry(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
