import { EXAM_CATEGORIES } from '@/data/examCategories';

/**
 * Explicit mapping from 2026 syllabus catalog sub-exam IDs
 * to live Supabase `exams.slug` rows.
 */
export const SUB_EXAM_TO_DB_SLUG = {
  'ssc-cgl': 'ssc-cgl',
  'ssc-chsl': 'ssc-chsl',
  'ssc-cpo': 'ssc-cpo',
  'ssc-gd': 'ssc-gd',
  'ibps-po': 'ibps-po-prelims',
  'sbi-po': 'sbi-po-prelims',
  'rrb-ntpc': 'rrb-ntpc',
  'rrb-group-d': 'rrb-group-d',
  'upsc-cse': 'upsc-cse-prelims',
  'up-police-constable': 'up-police',
  'up-police-si': 'up-police-si',
  ctet: 'ctet',
  cds: 'upsc-cds',
  'jee-main': 'jee-main',
  'neet-ug': 'neet-ug',
  'gate-2026': 'gate-2026',
  'cuet-ug': 'cuet-ug',
};

const DB_SLUG_TO_SUB_EXAM_ID = Object.fromEntries(
  Object.entries(SUB_EXAM_TO_DB_SLUG).map(([catalogId, dbSlug]) => [
    dbSlug,
    catalogId,
  ])
);

const CATEGORY_ROUTE_SLUGS = {
  ssc: 'ssc',
  banking: 'banking',
  railway: 'railways',
  railways: 'railways',
  upsc: 'upsc-state-psc',
  'upsc-state-psc': 'upsc-state-psc',
  police: 'police',
  teaching: 'teaching',
  defence: 'defence',
  'engineering-medical': 'engineering-medical',
};

const CATEGORY_SHORT_LABELS = {
  ssc: 'SSC',
  banking: 'Banking',
  railway: 'Railways',
  upsc: 'UPSC',
  police: 'Police',
  teaching: 'Teaching',
  defence: 'Defence',
  'engineering-medical': 'Engineering & Medical',
};

export function normalizeCatalogSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getCanonicalCategoryRouteSlug(categoryOrSlug) {
  const raw =
    typeof categoryOrSlug === 'string'
      ? categoryOrSlug
      : categoryOrSlug?.slug || categoryOrSlug?.id || '';
  const clean = normalizeCatalogSlug(raw);
  return CATEGORY_ROUTE_SLUGS[clean] || clean;
}

export function getCategoryShortLabel(cat) {
  if (!cat) return 'Exams';
  return CATEGORY_SHORT_LABELS[cat.id] || cat.name || cat.shortCode || 'Exams';
}

export function getCategorySearchPlaceholder(cat) {
  const label = getCategoryShortLabel(cat);
  const examples = (cat?.subExams || [])
    .slice(0, 3)
    .map((s) => String(s.name || '').split('(')[0].trim())
    .filter(Boolean);
  if (examples.length === 0) {
    return `Search ${label} exams...`;
  }
  return `Search ${label} exams (e.g., ${examples.join(', ')})...`;
}

export function findCatalogCategoryBySlug(rawSlug) {
  const clean = normalizeCatalogSlug(rawSlug);
  if (!clean) return null;
  const canonicalRoute = CATEGORY_ROUTE_SLUGS[clean] || clean;
  return (
    EXAM_CATEGORIES.find((cat) => {
      const catRoute = getCanonicalCategoryRouteSlug(cat);
      return (
        cat.id === clean ||
        cat.slug === clean ||
        catRoute === clean ||
        catRoute === canonicalRoute
      );
    }) || null
  );
}

export function findCatalogSubExam(catalogCategory, rawExamSlug) {
  const clean = normalizeCatalogSlug(rawExamSlug);
  if (!clean) return null;
  const mappedId = DB_SLUG_TO_SUB_EXAM_ID[clean] || clean;

  if (catalogCategory) {
    const found = (catalogCategory.subExams || []).find(
      (s) =>
        normalizeCatalogSlug(s.id) === mappedId ||
        normalizeCatalogSlug(s.id) === clean ||
        SUB_EXAM_TO_DB_SLUG[s.id] === clean
    );
    if (found) return { category: catalogCategory, subExam: found };
  }

  for (const cat of EXAM_CATEGORIES) {
    const found = (cat.subExams || []).find(
      (s) =>
        normalizeCatalogSlug(s.id) === mappedId ||
        normalizeCatalogSlug(s.id) === clean ||
        SUB_EXAM_TO_DB_SLUG[s.id] === clean
    );
    if (found) return { category: cat, subExam: found };
  }
  return null;
}

export function getMappedDbSlug(subExamId) {
  return SUB_EXAM_TO_DB_SLUG[subExamId] || null;
}

/**
 * Builds enriched category & sub-exam availability stats using live Supabase data.
 * A sub-exam or category is marked live ONLY when total question count > 0.
 */
export function buildEnrichedCategories({
  dbCategories = [],
  dbExams = [],
  dbMocks = [],
  dbPyqMocks = [],
  dbSubjects = [],
  questionCountMap = new Map(),
} = {}) {
  const allLiveMocks = [...(dbMocks || []), ...(dbPyqMocks || [])];

  const getQCount = (mock) =>
    Number(mock?.questionCount ?? questionCountMap.get(mock?.id) ?? 0);

  const dbExamsBySlug = new Map();
  const dbExamsById = new Map();
  (dbExams || []).forEach((exam) => {
    const slug = normalizeCatalogSlug(exam.slug || exam.name);
    if (slug) dbExamsBySlug.set(slug, exam);
    if (exam.id) dbExamsById.set(exam.id, exam);
  });

  const statsByExamId = new Map();
  allLiveMocks.forEach((m) => {
    if (!m?.exam_id) return;
    const qCount = getQCount(m);
    if (qCount <= 0) return;
    const prev = statsByExamId.get(m.exam_id) || {
      mockCount: 0,
      questionCount: 0,
    };
    prev.mockCount += 1;
    prev.questionCount += qCount;
    statsByExamId.set(m.exam_id, prev);
  });

  const subjectCountByExamId = new Map();
  (dbSubjects || []).forEach((s) => {
    if (!s?.exam_id) return;
    subjectCountByExamId.set(
      s.exam_id,
      (subjectCountByExamId.get(s.exam_id) || 0) + 1
    );
  });

  const dbCategoryBySlug = new Map();
  (dbCategories || []).forEach((cat) => {
    const slug = normalizeCatalogSlug(cat.slug || cat.name);
    if (slug) dbCategoryBySlug.set(slug, cat);
  });

  return EXAM_CATEGORIES.map((cat) => {
    const routeSlug = getCanonicalCategoryRouteSlug(cat);
    const dbCat =
      dbCategoryBySlug.get(routeSlug) ||
      dbCategoryBySlug.get(normalizeCatalogSlug(cat.slug)) ||
      null;

    const usedDbExamIds = new Set();

    const catalogItems = (cat.subExams || []).map((sub) => {
      const mappedDbSlug = SUB_EXAM_TO_DB_SLUG[sub.id];
      const dbExam = mappedDbSlug ? dbExamsBySlug.get(mappedDbSlug) : null;
      const stats = dbExam
        ? statsByExamId.get(dbExam.id) || { mockCount: 0, questionCount: 0 }
        : { mockCount: 0, questionCount: 0 };

      if (dbExam?.id) usedDbExamIds.add(dbExam.id);

      const urlExamSlug = dbExam
        ? normalizeCatalogSlug(dbExam.slug || dbExam.name)
        : normalizeCatalogSlug(sub.id);

      return {
        id: sub.id,
        urlSlug: urlExamSlug,
        href: `/exams/${routeSlug}/${urlExamSlug}`,
        name: sub.name,
        conductingBody: sub.conductingBody,
        stages: sub.stages,
        questions: sub.questions,
        marks: sub.marks,
        duration: sub.duration,
        negativeMarking: sub.negativeMarking,
        qualifyingCutoff: sub.qualifyingCutoff,
        difficultyLevel: sub.difficultyLevel,
        alert: sub.alert || null,
        subjectCount: (sub.subjects || []).length,
        subjectNames: (sub.subjects || []).map((s) => s.name),
        hasCatalogSyllabus: true,
        dbExamId: dbExam?.id || null,
        liveMockCount: stats.mockCount,
        liveQuestionCount: stats.questionCount,
        hasLiveQuestions: stats.questionCount > 0,
      };
    });

    // Include any extra active DB exams inside this category (e.g., UPPSC PCS, UP TGT/PGT)
    // so zero live mocks are ever hidden.
    const extraDbItems = [];
    if (dbCat) {
      (dbExams || [])
        .filter((e) => e.category_id === dbCat.id && !usedDbExamIds.has(e.id))
        .forEach((dbExam) => {
          const stats = statsByExamId.get(dbExam.id) || {
            mockCount: 0,
            questionCount: 0,
          };
          const urlExamSlug = normalizeCatalogSlug(dbExam.slug || dbExam.name);
          extraDbItems.push({
            id: `db-${dbExam.id}`,
            urlSlug: urlExamSlug,
            href: `/exams/${routeSlug}/${urlExamSlug}`,
            name: dbExam.name,
            conductingBody: getCategoryShortLabel(cat),
            stages: dbExam.description || 'Verified Live Exam Track',
            questions: null,
            marks: null,
            duration: null,
            negativeMarking: null,
            qualifyingCutoff: null,
            difficultyLevel: 'Moderate',
            alert: null,
            subjectCount: subjectCountByExamId.get(dbExam.id) || 0,
            subjectNames: (dbSubjects || [])
              .filter((s) => s.exam_id === dbExam.id)
              .map((s) => s.name),
            hasCatalogSyllabus: false,
            dbExamId: dbExam.id,
            liveMockCount: stats.mockCount,
            liveQuestionCount: stats.questionCount,
            hasLiveQuestions: stats.questionCount > 0,
          });
        });
    }

    const allSubExams = [...catalogItems, ...extraDbItems];
    const totalLiveMocks = allSubExams.reduce(
      (sum, item) => sum + item.liveMockCount,
      0
    );
    const totalLiveQuestions = allSubExams.reduce(
      (sum, item) => sum + item.liveQuestionCount,
      0
    );

    return {
      ...cat,
      routeSlug,
      routeHref: `/exams/${routeSlug}`,
      shortLabel: getCategoryShortLabel(cat),
      searchPlaceholder: getCategorySearchPlaceholder(cat),
      examCount: allSubExams.length,
      catalogExamCount: catalogItems.length,
      liveSubExamCount: allSubExams.filter((s) => s.hasLiveQuestions).length,
      liveMockCount: totalLiveMocks,
      liveQuestionCount: totalLiveQuestions,
      hasLiveQuestions: totalLiveQuestions > 0,
      enrichedSubExams: allSubExams,
    };
  });
}
