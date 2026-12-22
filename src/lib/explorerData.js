import { cache } from 'react';
import {
  buildCompetitiveSlotsIndex,
  buildCountMapFromEmbeddedMocks,
  buildUniversitySlotsIndex,
} from '@/lib/catalogData';
import {
  inferTestSubject,
  isMisplacedUniversityMock,
  sortMocksNaturally,
} from '@/utils/inferTestSubject';
import { createPublicClient } from '@/lib/supabase/public';
import { withTimeout } from '@/lib/async';

/**
 * Verified duplicate-question-set mock IDs (100% identical mock_test_questions SHA-1 hash,
 * 0 test_attempts). Filtered safely at read time so zero real questions or attempts are deleted.
 */
export const DUPLICATE_HASH_DROP_IDS = new Set([
  '2bd4d6c6-8917-47cc-a82c-1ebb5439defb', // SSC CGL — SI & CI Topic Test (dup of Simple & Compound Interest, 10q)
  '0a1c4067-f4e4-4cce-a38d-b4b72bde62fd', // SSC CGL 2024 Tier-I Solved Paper (dup hash of 2025, 25q)
  '5df437c5-ead2-44cf-ab85-6909a0041343', // SSC CGL 2022 Tier-I Official Paper (dup hash of 2025, 25q)
  '2c7a36f6-38f2-45b8-8e6a-928d1a926ea9', // UP Police SI 2024 Solved Reference Paper (dup hash of 2025, 25q)
  '0b6b5f4d-3438-4583-a360-9337b5632582', // UP Police Constable 2024 Re-Exam Official Paper (dup hash of 2025, 25q)
  'ffb9c69c-5f27-439d-be7a-805fb74de5d2', // RRB NTPC 2024 CBT-1 Solved PYQ Paper (dup hash of 2025, 25q)
]);

const COMPETITIVE_MOCK_BASE_FIELDS =
  'id, exam_id, exam_subject_id, university_subject_id, slot_number, title, test_type, subject_name, topic_name, year, shift, duration_minutes, positive_marks, negative_marks, is_free, is_published, created_at';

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

const MOCK_PAGE_SIZE = 1000;
const MAX_MOCK_PAGES = 10;

async function fetchPaginatedMocks(db, fields, { isUniversity = false } = {}) {
  const buildQuery = (withCount = false) => {
    let q = db
      .from('mock_tests')
      .select(fields, withCount ? { count: 'exact' } : undefined)
      .eq('is_published', true)
      .order('id', { ascending: true });
    if (isUniversity) {
      q = q.not('university_subject_id', 'is', null);
    } else {
      q = q.is('university_subject_id', null).not('exam_id', 'is', null);
    }
    return q;
  };

  const first = await withTimeout(
    buildQuery(true).range(0, MOCK_PAGE_SIZE - 1),
    10000,
    { data: null, count: null, error: { message: 'Timed out' } }
  );
  if (first?.error || !Array.isArray(first?.data)) {
    return { data: null, error: first?.error || new Error('Query failed') };
  }

  const all = [...first.data];
  const totalCount = typeof first.count === 'number' ? first.count : null;

  if (totalCount !== null && totalCount > all.length) {
    const pageCount = Math.min(MAX_MOCK_PAGES, Math.ceil(totalCount / MOCK_PAGE_SIZE));
    const rest = await Promise.allSettled(
      Array.from({ length: pageCount - 1 }, (_, i) => {
        const from = (i + 1) * MOCK_PAGE_SIZE;
        return withTimeout(
          buildQuery(false).range(from, from + MOCK_PAGE_SIZE - 1),
          10000,
          { data: [], error: null }
        );
      })
    );
    rest.forEach((res) => {
      if (res.status === 'fulfilled' && !res.value?.error && Array.isArray(res.value?.data)) {
        all.push(...res.value.data);
      }
    });
  } else if (totalCount === null && first.data.length === MOCK_PAGE_SIZE) {
    for (let page = 1; page < MAX_MOCK_PAGES; page += 1) {
      const from = page * MOCK_PAGE_SIZE;
      const next = await withTimeout(
        buildQuery(false).range(from, from + MOCK_PAGE_SIZE - 1),
        10000,
        { data: [], error: null }
      );
      if (next?.error || !Array.isArray(next?.data) || next.data.length === 0) break;
      all.push(...next.data);
      if (next.data.length < MOCK_PAGE_SIZE) break;
    }
  }

  return { data: all, error: null };
}

async function fetchMocksSafely(db, { isUniversity = false } = {}) {
  const baseFields = isUniversity
    ? UNIVERSITY_MOCK_BASE_FIELDS
    : COMPETITIVE_MOCK_BASE_FIELDS;

  try {
    const withCounts = await fetchPaginatedMocks(
      db,
      `${baseFields}, mock_test_questions(count)`,
      { isUniversity }
    );
    if (!withCounts?.error && Array.isArray(withCounts?.data)) {
      return withCounts.data;
    }
  } catch {
    // Fall back to plain query without embedded counts below
  }

  try {
    const plain = await fetchPaginatedMocks(db, baseFields, { isUniversity });
    return Array.isArray(plain?.data) ? plain.data : [];
  } catch {
    return [];
  }
}

/**
 * Deduplicates mock_tests strictly by ID, verified identical-question-set hash IDs,
 * and canonical (exam_id, test_type, subject, normalizedTitle), keeping the highest questionCount.
 */
function dedupeMocks(mocks = []) {
  const byId = new Map();
  (mocks ?? []).forEach((m) => {
    if (!m?.id || DUPLICATE_HASH_DROP_IDS.has(m.id)) return;
    const prev = byId.get(m.id);
    if (!prev || Number(m.questionCount || 0) > Number(prev.questionCount || 0)) {
      byId.set(m.id, m);
    }
  });

  const byCanonical = new Map();
  byId.forEach((m) => {
    const scopeId = m.university_subject_id || m.exam_id || 'global';
    const subjKey = m.canonicalSubject?.key || String(m.subject_name || '').trim().toLowerCase();
    const normTitle = String(m.title || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    const key = `${scopeId}::${m.test_type || ''}::${subjKey}::${normTitle}`;
    const prev = byCanonical.get(key);
    if (!prev || Number(m.questionCount || 0) > Number(prev.questionCount || 0)) {
      byCanonical.set(key, m);
    }
  });

  return Array.from(byCanonical.values());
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

    const subjectsByExam = new Map();
    subjects.forEach((s) => {
      if (!subjectsByExam.has(s.exam_id)) subjectsByExam.set(s.exam_id, []);
      subjectsByExam.get(s.exam_id).push(s);
    });

    const questionCountMap = buildCountMapFromEmbeddedMocks(allMocks);
    const enrichedMocks = sortMocksNaturally(
      dedupeMocks(
        allMocks
          .filter((m) => !isMisplacedUniversityMock(m))
          .map((m) => {
            const { mock_test_questions: _mtq, questions: _qs, ...plain } = m;
            const examSubjs = subjectsByExam.get(plain.exam_id) || [];
            const canonicalSubject =
              plain.test_type === 'sectional' || plain.test_type === 'topic'
                ? inferTestSubject(plain, examSubjs)
                : null;
            return {
              ...plain,
              canonicalSubject,
              questionCount: questionCountMap.get(m.id) ?? 0,
            };
          })
      ).filter((m) => Number(m.questionCount || 0) > 0)
    );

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
    const enrichedMocks = dedupeMocks(
      allMocks.map((m) => {
        const { mock_test_questions: _mtq, questions: _qs, ...plain } = m;
        return {
          ...plain,
          questionCount: questionCountMap.get(m.id) ?? 0,
        };
      })
    ).filter((m) => Number(m.questionCount || 0) > 0);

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
