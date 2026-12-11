/**
 * Canonical 5-role RBAC helpers for ReeMock (#8).
 * Hierarchy: owner > admin > reviewer / editor > student (Learner / Student).
 * Legacy `teacher` role maps cleanly to `editor` capability level.
 */

export const ALL_ROLES = ['owner', 'admin', 'editor', 'reviewer', 'student'];

export const STAFF_ROLES = ['owner', 'admin', 'editor', 'reviewer', 'teacher'];

export const ROLE_LABELS = {
  owner: 'Owner',
  admin: 'Admin',
  editor: 'Editor',
  reviewer: 'Reviewer',
  teacher: 'Editor (Legacy)',
  student: 'Learner / Student',
};

export const ROLE_PERMISSIONS_GUIDE = [
  {
    role: 'owner',
    title: 'Owner',
    badgeClass: 'border-amber-200 bg-amber-50 text-[#C2410C]',
    summary:
      'Full platform control including site settings, backups, audit logs, and role assignments. Protected from demotion or suspension.',
  },
  {
    role: 'admin',
    title: 'Admin',
    badgeClass: 'border-orange-200 bg-[#FFF7ED] text-[#FF6B00]',
    summary:
      'Manages exams, question banks, tests, batches, analytics, students, and site settings. Cannot modify Owner accounts.',
  },
  {
    role: 'editor',
    title: 'Editor',
    badgeClass: 'border-blue-200 bg-[#F3F8FF] text-blue-700',
    summary:
      'Creates and edits draft questions, imports sheets to review queue, and prepares PYQs & capsules. Cannot directly publish or alter roles.',
  },
  {
    role: 'reviewer',
    title: 'Reviewer',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    summary:
      'Inspects pending questions, adds reviewer comments, resolves student doubt reports, and approves or rejects submissions.',
  },
  {
    role: 'student',
    title: 'Learner / Student',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-700',
    summary:
      'Standard student account with access to mock tests, practice builder, PYQ resources, current affairs, and scorecards.',
  },
];

export function normalizeRole(role) {
  const val = String(role || 'student')
    .trim()
    .toLowerCase();
  if (val === 'teacher') return 'editor';
  if (ALL_ROLES.includes(val)) return val;
  return 'student';
}

export function getRoleDisplayLabel(role) {
  const raw = String(role || 'student')
    .trim()
    .toLowerCase();
  return ROLE_LABELS[raw] || 'Learner / Student';
}

export function isStaffRole(role) {
  const raw = String(role || '')
    .trim()
    .toLowerCase();
  return STAFF_ROLES.includes(raw);
}

export function isAdminOrOwner(role) {
  const norm = normalizeRole(role);
  return norm === 'owner' || norm === 'admin';
}

export function canReviewQuestions(role) {
  const norm = normalizeRole(role);
  return norm === 'owner' || norm === 'admin' || norm === 'reviewer';
}

export function canPublishQuestions(role) {
  const norm = normalizeRole(role);
  return norm === 'owner' || norm === 'admin';
}

export function canEditQuestions(role) {
  return isStaffRole(role);
}

export function canManageUsersAndSettings(role) {
  return isAdminOrOwner(role);
}

/**
 * Validates whether an actor is allowed to mutate role or suspension on a target user.
 */
export function canModifyTargetUser({
  actorRole,
  actorId,
  targetRole,
  targetId,
  nextRole = null,
}) {
  const normActor = normalizeRole(actorRole);
  const normTarget = normalizeRole(targetRole);
  const normNext = nextRole ? normalizeRole(nextRole) : null;

  if (!isAdminOrOwner(normActor)) {
    return { allowed: false, reason: 'Only Owner or Admin can manage accounts.' };
  }
  if (normTarget === 'owner') {
    return {
      allowed: false,
      reason: 'Owner accounts are protected and cannot be modified or suspended.',
    };
  }
  if (normNext === 'owner' && normActor !== 'owner') {
    return {
      allowed: false,
      reason: 'Only an existing Owner can assign the Owner role.',
    };
  }
  if (actorId && targetId && actorId === targetId && normNext && normNext !== normActor) {
    return {
      allowed: false,
      reason: 'You cannot downgrade your own active administrative account.',
    };
  }
  return { allowed: true, reason: '' };
}
