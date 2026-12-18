import { cache } from 'react';
import {
  buildCompetitiveSlotsIndex,
  buildCountMapFromEmbeddedMocks,
  buildUniversitySlotsIndex,
} from '@/lib/catalogData';
import { createPublicClient } from '@/lib/supabase/public';
import { withTimeout } from '@/lib/async';

const COMPETITIVE_MOCK_BASE_FIELDS =
  'id, exam_id, exam_subject_id, university_subject_id, slot_number, title, test_type, subject_name, year, shift, duration_minutes, positive_marks, negative_marks, is_free, is_published';

const UNIVERSITY_MOCK_BASE_FIELDS =
  'id, university_subject_id, slot_number, title, test_type, subject_name, year, shift, duration_minutes, positive_marks, negative_marks, is_free, is_published';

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

export const getCachedCompetitiveExplorerData = cache(() =>
  getCompetitiveExplorerData()
);

export const getCachedUniversityExplorerData = cache(() =>
  getUniversityExplorerData()
);

function emptyCompetitiveData() {
  return {
    categories: [],
    exams: [],
    subjects: [],
    mocks: [],
    pyqMocks: [],
    questionCountMap: new Map(),
    slotsIndex: {},
  };
}

function emptyUniversityData() {
  return {
    courses: [],
    semesters: [],
    subjects: [],
    theoryQuestions: [],
    mocks: [],
    pyqMocks: [],
    questionCountMap: new Map(),
    slotsIndex: {},
  };
}

async function fetchMocksSafely(db, { isUniversity = false } = {}) {
  const baseFields = isUniversity
    ? UNIVERSITY_MOCK_BASE_FIELDS
    : COMPETITIVE_MOCK_BASE_FIELDS;

  const buildBase = (fields) => {
    let q = db.from('mock_tests').select(fields).eq('is_published', true);
    if (isUniversity) {
      q = q.not('university_subject_id', 'is', null);
    } else {
      q = q.is('university_subject_id', null).not('exam_id', 'is', null);
    }
    return q;
  };

  try {
    const withCounts = await withTimeout(
      buildBase(`${baseFields}, mock_test_questions(count)`),
      8000,
      { data: null, error: { message: 'Timed out' } }
    );
    if (!withCounts?.error && Array.isArray(withCounts?.data)) {
      return withCounts.data;
    }
  } catch {
    // Fall back to plain query without embedded counts below
  }

  try {
    const plain = await withTimeout(
      buildBase(baseFields),
      8000,
      { data: [], error: null }
    );
    return Array.isArray(plain?.data) ? plain.data : [];
  } catch {
    return [];
  }
}

export async function getCompetitiveExplorerData(passedDb = null) {
  const db = passedDb || createPublicClient();
  if (!db) return emptyCompetitiveData();

  try {
    const [catSettled, examSettled, subjSettled, mocksSettled] =
      await Promise.allSettled([
        withTimeout(
          db
            .from('exam_categories')
            .select('id, name, slug, display_order')
            .order('display_order', { ascending: true }),
          8000,
          { data: [], error: null }
        ),
        withTimeout(
          db
            .from('exams')
            .select(
              'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json'
            )
            .eq('is_active', true)
            .order('name', { ascending: true }),
          8000,
          { data: [], error: null }
        ),
        withTimeout(
          db
            .from('exam_subjects')
            .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
            .order('sort_order', { ascending: true }),
          8000,
          { data: [], error: null }
        ),
        fetchMocksSafely(db, { isUniversity: false }),
      ]);

    const categories =
      catSettled.status === 'fulfilled' && !catSettled.value?.error
        ? catSettled.value?.data ?? []
        : [];
    const exams =
      examSettled.status === 'fulfilled' && !examSettled.value?.error
        ? examSettled.value?.data ?? []
        : [];
    const subjects =
      subjSettled.status === 'fulfilled' && !subjSettled.value?.error
        ? subjSettled.value?.data ?? []
        : [];
    const allMocks =
      mocksSettled.status === 'fulfilled' && Array.isArray(mocksSettled.value)
        ? mocksSettled.value
        : [];

    const questionCountMap = buildCountMapFromEmbeddedMocks(allMocks);
    const enrichedMocks = allMocks.map((m) => {
      const { mock_test_questions: _mtq, questions: _qs, ...plain } = m;
      return {
        ...plain,
        questionCount: questionCountMap.get(m.id) ?? 0,
      };
    });

    const mocks = enrichedMocks.filter((m) => m.test_type !== 'pyq_mock');
    const pyqMocks = enrichedMocks.filter((m) => m.test_type === 'pyq_mock');
    const slotsIndex = buildCompetitiveSlotsIndex(
      mocks,
      subjects,
      questionCountMap
    );

    return {
      categories,
      exams,
      subjects,
      mocks,
      pyqMocks,
      questionCountMap,
      slotsIndex,
    };
  } catch {
    return emptyCompetitiveData();
  }
}

export async function getUniversityExplorerData(passedDb = null) {
  const db = passedDb || createPublicClient();
  if (!db) return emptyUniversityData();

  try {
    const [
      courseSettled,
      semSettled,
      subjSettled,
      theorySettled,
      mocksSettled,
    ] = await Promise.allSettled([
      withTimeout(
        db
          .from('university_courses')
          .select(
            'id, name, slug, short_code, duration_years, total_semesters, sort_order, is_active'
          )
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        db
          .from('university_semesters')
          .select('id, course_id, semester_number, exam_mode, title')
          .order('semester_number', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        db
          .from('university_subjects')
          .select('id, semester_id, name, slug, sort_order')
          .order('sort_order', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        db
          .from('university_theory_questions')
          .select('*')
          .order('sort_order', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      fetchMocksSafely(db, { isUniversity: true }),
    ]);

    const courses =
      courseSettled.status === 'fulfilled' && !courseSettled.value?.error
        ? courseSettled.value?.data ?? []
        : [];
    const semesters =
      semSettled.status === 'fulfilled' && !semSettled.value?.error
        ? semSettled.value?.data ?? []
        : [];
    const subjects =
      subjSettled.status === 'fulfilled' && !subjSettled.value?.error
        ? subjSettled.value?.data ?? []
        : [];
    const theoryQuestions =
      theorySettled.status === 'fulfilled' && !theorySettled.value?.error
        ? theorySettled.value?.data ?? []
        : [];
    const allMocks =
      mocksSettled.status === 'fulfilled' && Array.isArray(mocksSettled.value)
        ? mocksSettled.value
        : [];

    const questionCountMap = buildCountMapFromEmbeddedMocks(allMocks);
    const enrichedMocks = allMocks.map((m) => {
      const { mock_test_questions: _mtq, questions: _qs, ...plain } = m;
      return {
        ...plain,
        questionCount: questionCountMap.get(m.id) ?? 0,
      };
    });

    const mocks = enrichedMocks.filter((m) => m.test_type !== 'pyq_mock');
    const pyqMocks = enrichedMocks.filter((m) => m.test_type === 'pyq_mock');
    const slotsIndex = buildUniversitySlotsIndex(mocks, questionCountMap);

    return {
      courses,
      semesters,
      subjects,
      theoryQuestions,
      mocks,
      pyqMocks,
      questionCountMap,
      slotsIndex,
    };
  } catch {
    return emptyUniversityData();
  }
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
