import { COMPETITIVE_CATEGORIES, UNIVERSITY_COURSES } from '@/lib/onboarding';

const CATEGORY_ALIASES = new Map([
  ['ssc', 'ssc'],
  ['ssccgl', 'ssc'],
  ['sscchsl', 'ssc'],
  ['ssccpo', 'ssc'],
  ['sscmts', 'ssc'],
  ['sscgd', 'ssc'],
  ['police', 'police'],
  ['uppolice', 'police'],
  ['delhipolice', 'police'],
  ['constable', 'police'],
  ['subinspector', 'police'],
  ['railways', 'railways'],
  ['railway', 'railways'],
  ['rrb', 'railways'],
  ['rrbntpc', 'railways'],
  ['rrbgroupd', 'railways'],
  ['rrbalp', 'railways'],
  ['rrbje', 'railways'],
  ['banking', 'banking'],
  ['bank', 'banking'],
  ['ibps', 'banking'],
  ['sbi', 'banking'],
  ['rbi', 'banking'],
  ['upscstatepsc', 'upsc-state-psc'],
  ['upscpsc', 'upsc-state-psc'],
  ['upsc', 'upsc-state-psc'],
  ['statepsc', 'upsc-state-psc'],
  ['psc', 'upsc-state-psc'],
  ['uppsc', 'upsc-state-psc'],
  ['bpsc', 'upsc-state-psc'],
  ['ias', 'upsc-state-psc'],
  ['roaro', 'upsc-state-psc'],
  ['teaching', 'teaching'],
  ['ctet', 'teaching'],
  ['uptet', 'teaching'],
  ['kvs', 'teaching'],
  ['supertet', 'teaching'],
  ['defence', 'defence'],
  ['defense', 'defence'],
  ['nda', 'defence'],
  ['cds', 'defence'],
  ['afcat', 'defence'],
  ['agniveer', 'defence'],
  ['engineeringmedical', 'engineering-medical'],
  ['engmed', 'engineering-medical'],
  ['engineering', 'engineering-medical'],
  ['medical', 'engineering-medical'],
  ['jee', 'engineering-medical'],
  ['neet', 'engineering-medical'],
  ['neetug', 'engineering-medical'],
  ['cuet', 'engineering-medical'],
  ['gate', 'engineering-medical'],
]);

const COURSE_ALIASES = new Map([
  ['ba', 'ba'],
  ['bachelorofarts', 'ba'],
  ['bsc', 'bsc'],
  ['bachelorofscience', 'bsc'],
  ['bca', 'bca'],
  ['bachelorofcomputerapplications', 'bca'],
  ['bcom', 'bcom'],
  ['bachelorofcommerce', 'bcom'],
  ['bba', 'bba'],
  ['bachelorofbusinessadministration', 'bba'],
]);

const CATEGORY_LABEL_BY_SLUG = new Map(
  COMPETITIVE_CATEGORIES.map((c) => [c.slug, c.label])
);
const COURSE_LABEL_BY_SLUG = new Map(
  UNIVERSITY_COURSES.map((c) => [c.slug, c.label])
);

const TEST_TYPE_PRIORITY = {
  full_mock: 0,
  sectional: 1,
  topic: 2,
  pyq_mock: 3,
};

function compactKey(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^(cat|uni):/, '')
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

export function normalizeCategoryKey(val) {
  const compacted = compactKey(val);
  if (!compacted) return null;
  return CATEGORY_ALIASES.get(compacted) || null;
}

export function normalizeCourseKey(val) {
  const compacted = compactKey(val);
  if (!compacted) return null;
  return COURSE_ALIASES.get(compacted) || null;
}

export function getGoalScope(profile) {
  const track = String(profile?.target_track || '').trim().toLowerCase();
  const rawCats = Array.isArray(profile?.target_categories)
    ? profile.target_categories
    : [];

  const targetCategoryKeys = Array.from(
    new Set(rawCats.map((v) => normalizeCategoryKey(v)).filter(Boolean))
  );

  // Legacy profile fallback when target_categories was never populated
  if (targetCategoryKeys.length === 0 && profile?.target_exam && track !== 'university') {
    const legacyCat = normalizeCategoryKey(profile.target_exam);
    if (legacyCat) targetCategoryKeys.push(legacyCat);
  }

  let targetCourseKey = normalizeCourseKey(profile?.target_course);
  if (!targetCourseKey && profile?.target_exam && track !== 'competitive') {
    const legacyCourse = normalizeCourseKey(profile.target_exam);
    if (legacyCourse) targetCourseKey = legacyCourse;
  }

  if (track === 'competitive') {
    targetCourseKey = null;
  } else if (track === 'university') {
    targetCategoryKeys.length = 0;
  }

  const parsedSem = Number(profile?.target_semester);
  const targetSemester =
    targetCourseKey && Number.isInteger(parsedSem) && parsedSem >= 1 && parsedSem <= 6
      ? parsedSem
      : null;

  const hasExplicitGoal = targetCategoryKeys.length > 0 || Boolean(targetCourseKey);

  let viewAllHref = '/exams';
  let viewAllLabel = 'View All Mocks';

  if (targetCategoryKeys.length === 1 && !targetCourseKey) {
    const slug = targetCategoryKeys[0];
    const label = CATEGORY_LABEL_BY_SLUG.get(slug) || slug;
    viewAllHref = `/exams/${slug}`;
    viewAllLabel = `View All ${label} Mocks`;
  } else if (targetCourseKey && targetCategoryKeys.length === 0) {
    const label = COURSE_LABEL_BY_SLUG.get(targetCourseKey) || targetCourseKey.toUpperCase();
    viewAllHref = targetSemester
      ? `/university/${targetCourseKey}/sem-${targetSemester}`
      : `/university/${targetCourseKey}`;
    viewAllLabel = `View All ${label} Mocks`;
  }

  return {
    hasExplicitGoal,
    targetCategoryKeys,
    targetCourseKey,
    targetSemester,
    viewAllHref,
    viewAllLabel,
  };
}

export function testMatchesGoal(test, goalScope) {
  if (!test || !goalScope?.hasExplicitGoal) return false;

  const catKey = normalizeCategoryKey(test.exams?.exam_categories?.slug);
  if (catKey && goalScope.targetCategoryKeys.includes(catKey)) {
    return true;
  }

  const courseKey = normalizeCourseKey(
    test.university_subjects?.university_semesters?.university_courses?.slug
  );
  if (courseKey && goalScope.targetCourseKey && courseKey === goalScope.targetCourseKey) {
    return true;
  }

  return false;
}

function getDiversityKey(test) {
  const examSlug =
    test.exams?.slug ||
    test.university_subjects?.university_semesters?.university_courses?.slug ||
    '';
  const subj = String(test.subject_name || '')
    .trim()
    .toLowerCase();
  const baseTitle = String(test.title || '')
    .replace(/\s*(sectional|topic|full)?\s*(mock|test)?\s*#?\d+.*$/i, '')
    .trim()
    .toLowerCase();
  return `${examSlug}|${subj || baseTitle}`;
}

export function pickRecommendedMocks(
  candidateMocks = [],
  {
    goalScope = null,
    completedTestIds = new Set(),
    activePassKeys = [],
    limit = 3,
  } = {}
) {
  const passSet = new Set(Array.isArray(activePassKeys) ? activePassKeys : []);
  const completedSet =
    completedTestIds instanceof Set
      ? completedTestIds
      : new Set(Array.isArray(completedTestIds) ? completedTestIds : []);

  const isOwned = (t) => {
    const courseKey = normalizeCourseKey(
      t.university_subjects?.university_semesters?.university_courses?.slug
    );
    if (courseKey) {
      return passSet.has(`uni:${courseKey}`) || passSet.has('uni:all');
    }
    const catKey = normalizeCategoryKey(t.exams?.exam_categories?.slug);
    if (!catKey) return false;
    const passKey =
      catKey === 'upsc-state-psc'
        ? 'cat:upsc-psc'
        : catKey === 'engineering-medical'
          ? 'cat:eng-med'
          : `cat:${catKey}`;
    return passSet.has(passKey);
  };

  // STRICT goal filter: ZERO cross-category fallback when an explicit goal is set.
  let pool = goalScope?.hasExplicitGoal
    ? candidateMocks.filter((t) => testMatchesGoal(t, goalScope))
    : [...candidateMocks];

  // Exclude mocks the student already completed.
  pool = pool.filter((t) => t?.id && !completedSet.has(t.id));

  if (pool.length === 0) return [];

  pool.sort((a, b) => {
    // Prefer owned pass within the allowed pool
    const ownDiff = (isOwned(a) ? 0 : 1) - (isOwned(b) ? 0 : 1);
    if (ownDiff !== 0) return ownDiff;

    // For university goals with a selected semester, prefer that semester first
    if (goalScope?.targetSemester) {
      const semA =
        Number(a.university_subjects?.university_semesters?.semester_number || 0) ===
        goalScope.targetSemester
          ? 0
          : 1;
      const semB =
        Number(b.university_subjects?.university_semesters?.semester_number || 0) ===
        goalScope.targetSemester
          ? 0
          : 1;
      if (semA !== semB) return semA - semB;
    }

    // Priority: Full-Length → Sectional → Topic → PYQ
    const typeA = TEST_TYPE_PRIORITY[a.test_type] ?? 4;
    const typeB = TEST_TYPE_PRIORITY[b.test_type] ?? 4;
    if (typeA !== typeB) return typeA - typeB;

    // Stable tie-breaker by exam/title so full mocks don't shuffle randomly
    return String(a.title || '').localeCompare(String(b.title || ''));
  });

  // Diversity pass: prefer distinct exam/subject pairs (and distinct exams across full mocks first)
  const picked = [];
  const usedIds = new Set();
  const usedExams = new Set();
  const usedDivKeys = new Set();

  for (const t of pool) {
    if (picked.length >= limit) break;
    const examKey =
      t.exams?.slug ||
      t.university_subjects?.university_semesters?.university_courses?.slug ||
      '';
    const divKey = getDiversityKey(t);
    if (examKey && !usedExams.has(examKey) && !usedDivKeys.has(divKey)) {
      picked.push(t);
      usedIds.add(t.id);
      usedExams.add(examKey);
      usedDivKeys.add(divKey);
    }
  }

  for (const t of pool) {
    if (picked.length >= limit) break;
    if (usedIds.has(t.id)) continue;
    const divKey = getDiversityKey(t);
    if (!usedDivKeys.has(divKey)) {
      picked.push(t);
      usedIds.add(t.id);
      usedDivKeys.add(divKey);
    }
  }

  for (const t of pool) {
    if (picked.length >= limit) break;
    if (usedIds.has(t.id)) continue;
    picked.push(t);
    usedIds.add(t.id);
  }

  return picked;
}
