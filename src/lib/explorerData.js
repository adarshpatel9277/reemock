import { cache } from 'react';
import {
  buildCompetitiveSlotsIndex,
  buildCountMapFromEmbeddedMocks,
  buildUniversitySlotsIndex,
} from '@/lib/catalogData';
import {
  getCachedExamMockCounts,
  getCachedMockTestsByFilter,
  getExamCategories,
  getExams,
  getExamSubjects,
  getUniversityCourses,
  getUniversitySemesters,
  getUniversitySubjects,
  getUniversityTheoryQuestionsBySubjectIds,
} from '@/lib/cachedData';

export function toSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function decodeSlug(raw) {
  const str = String(raw ?? '').trim();
  try {
    return decodeURIComponent(str).toLowerCase().trim();
  } catch {
    return str.toLowerCase().trim();
  }
}

export function canonicalSlug(value, fallback = '') {
  return toSlug(value) || toSlug(fallback);
}

export function parseSemesterNumber(raw) {
  const clean = decodeSlug(raw);
  const stripped = clean.replace(/^(?:semester|sem)-/i, '');
  if (!/^\d+$/.test(stripped)) return null;
  const num = Number(stripped);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function formatSemesterSlug(num) {
  return `sem-${Number(num)}`;
}

export function matchesSlug(row, rawValue, extraFields = []) {
  const clean = decodeSlug(rawValue);
  const normalized = toSlug(clean);
  if (!clean) return false;
  const candidates = [row?.slug, ...extraFields];
  return candidates.some((val) => {
    if (!val) return false;
    return decodeSlug(val) === clean || (normalized && toSlug(val) === normalized);
  });
}

function enrichMockList(rawMocks = []) {
  const questionCountMap = buildCountMapFromEmbeddedMocks(rawMocks);
  const enriched = rawMocks.map((m) => {
    const { mock_test_questions: _mtq, questions: _qs, ...plain } = m;
    return {
      ...plain,
      questionCount: questionCountMap.get(m.id) ?? 0,
    };
  });
  return {
    questionCountMap,
    mocks: enriched.filter((m) => m.test_type !== 'pyq_mock'),
    pyqMocks: enriched.filter((m) => m.test_type === 'pyq_mock'),
  };
}

// Catalog-only metadata (cached 24h in Vercel Data Cache, zero mock_tests scan)
export const getCompetitiveCatalogMeta = cache(async () => {
  const [categories, exams, subjects] = await Promise.all([
    getExamCategories(),
    getExams(),
    getExamSubjects(),
  ]);
  return { categories, exams, subjects };
});

export const getUniversityCatalogMeta = cache(async () => {
  const [courses, semesters, subjects] = await Promise.all([
    getUniversityCourses(),
    getUniversitySemesters(),
    getUniversitySubjects(),
  ]);
  return { courses, semesters, subjects };
});

export const getCategoryMockCounts = cache(async (examIds = []) => {
  return getCachedExamMockCounts(examIds);
});

// Scoped to a single exam (zero full-table range loop)
export const getExamExplorerData = cache(async (examId, subjectsForExam = []) => {
  if (!examId) {
    return {
      mocks: [],
      pyqMocks: [],
      questionCountMap: new Map(),
      slotsIndex: {},
    };
  }
  const rawMocks = await getCachedMockTestsByFilter({
    examId,
    isUniversity: false,
    includeQuestionCount: true,
    limit: 200,
  });
  const { mocks, pyqMocks, questionCountMap } = enrichMockList(rawMocks);
  const slotsIndex = buildCompetitiveSlotsIndex(
    mocks,
    subjectsForExam,
    questionCountMap
  );
  return { mocks, pyqMocks, questionCountMap, slotsIndex };
});

// Scoped to a single university semester's subjects (zero full-table range loop)
export const getUniversitySemesterExplorerData = cache(
  async (subjectIds = [], { includeTheory = false } = {}) => {
    if (!Array.isArray(subjectIds) || subjectIds.length === 0) {
      return {
        mocks: [],
        pyqMocks: [],
        theoryQuestions: [],
        questionCountMap: new Map(),
        slotsIndex: {},
      };
    }

    const [rawMocks, theoryQuestions] = await Promise.all([
      getCachedMockTestsByFilter({
        universitySubjectIds: subjectIds,
        includeQuestionCount: true,
        limit: 200,
      }),
      includeTheory
        ? getUniversityTheoryQuestionsBySubjectIds(subjectIds)
        : Promise.resolve([]),
    ]);

    const { mocks, pyqMocks, questionCountMap } = enrichMockList(rawMocks);
    const slotsIndex = buildUniversitySlotsIndex(mocks, questionCountMap);
    return { mocks, pyqMocks, theoryQuestions, questionCountMap, slotsIndex };
  }
);

// Scoped to a single university subject
export const getUniversitySubjectExplorerData = cache(
  async (subjectId, { includeTheory = false } = {}) => {
    if (!subjectId) {
      return {
        mocks: [],
        pyqMocks: [],
        theoryQuestions: [],
        questionCountMap: new Map(),
        slotsIndex: {},
      };
    }

    const [rawMocks, theoryQuestions] = await Promise.all([
      getCachedMockTestsByFilter({
        universitySubjectId: subjectId,
        includeQuestionCount: true,
        limit: 100,
      }),
      includeTheory
        ? getUniversityTheoryQuestionsBySubjectIds([subjectId])
        : Promise.resolve([]),
    ]);

    const { mocks, pyqMocks, questionCountMap } = enrichMockList(rawMocks);
    const slotsIndex = buildUniversitySlotsIndex(mocks, questionCountMap);
    return { mocks, pyqMocks, theoryQuestions, questionCountMap, slotsIndex };
  }
);

// Backwards-compatible exports (now cached & catalog-only without full-table mock loops)
export const getCachedCompetitiveExplorerData = getCompetitiveCatalogMeta;
export const getCachedUniversityExplorerData = getUniversityCatalogMeta;

export async function getCompetitiveExplorerData() {
  const meta = await getCompetitiveCatalogMeta();
  return {
    ...meta,
    mocks: [],
    pyqMocks: [],
    questionCountMap: new Map(),
    slotsIndex: {},
  };
}

export async function getUniversityExplorerData() {
  const meta = await getUniversityCatalogMeta();
  return {
    ...meta,
    theoryQuestions: [],
    mocks: [],
    pyqMocks: [],
    questionCountMap: new Map(),
    slotsIndex: {},
  };
}

/**
 * Converts question-based PYQ mock tests into unified year-wise CBT cards.
 */
export function buildPyqCards({
  pyqMocks = [],
  questionCountMap = new Map(),
  fallbackSubjectLabel = '',
}) {
  return (pyqMocks ?? [])
    .map((mock) => {
      const qCount =
        typeof mock.questionCount === 'number'
          ? mock.questionCount
          : questionCountMap.get(mock.id) ?? 0;

      return {
        key: `mock-${mock.id}`,
        title: mock.title || 'Previous Year Question Paper',
        year: Number(mock.year) || null,
        shiftOrSubject:
          mock.shift || mock.subject_name || fallbackSubjectLabel,
        stageOrTag: 'Question-Based PYQ',
        questionCount: qCount,
        durationMinutes: Number(mock.duration_minutes) || 60,
        positiveMarks: Number(mock.positive_marks ?? 1),
        negativeMarks: Number(mock.negative_marks ?? 0),
        mockId: mock.id,
        isFree: mock.is_free !== false,
      };
    })
    .sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
}
