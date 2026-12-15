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

function emptyCompetitiveData() {
  return {
    categories: [],
    exams: [],
    subjects: [],
    mocks: [],
    pyqMocks: [],
    pyqMaterials: [],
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
    pyqMaterials: [],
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
    const [catSettled, examSettled, subjSettled, mocksSettled, pyqSettled] =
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
        withTimeout(
          db
            .from('pyq_materials')
            .select(
              'id, exam_id, batch_id, title, year, shift, subject, pdf_url, is_free, chapter_name, material_type, stage, authenticity'
            )
            .eq('material_type', 'pyq')
            .order('year', { ascending: false }),
          8000,
          { data: [], error: null }
        ),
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
    const pyqMaterials =
      pyqSettled.status === 'fulfilled' && !pyqSettled.value?.error
        ? pyqSettled.value?.data ?? []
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
      pyqMaterials,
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
      pyqSettled,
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
      withTimeout(
        db
          .from('pyq_materials')
          .select(
            'id, exam_id, batch_id, title, year, shift, subject, pdf_url, is_free, chapter_name, material_type, stage, authenticity'
          )
          .eq('material_type', 'pyq')
          .order('year', { ascending: false }),
        8000,
        { data: [], error: null }
      ),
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
    const pyqMaterials =
      pyqSettled.status === 'fulfilled' && !pyqSettled.value?.error
        ? pyqSettled.value?.data ?? []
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
      pyqMaterials,
      questionCountMap,
      slotsIndex,
    };
  } catch {
    return emptyUniversityData();
  }
}

/**
 * Matches university semester PYQ materials via normalized stage prefix (e.g. "BCA Sem 2").
 */
export function matchUniversityMaterialsForSemester(
  pyqMaterials = [],
  courseRow = null,
  semRow = null
) {
  if (!courseRow || !semRow) return [];
  const courseCode = String(courseRow.short_code || courseRow.slug || '')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase();
  const targetPrefix = `${courseCode} SEM ${semRow.semester_number}`;
  return (pyqMaterials ?? []).filter((m) => {
    const normalizedStage = String(m.stage || '')
      .replace(/[^a-z0-9 ]/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();
    return normalizedStage.includes(targetPrefix);
  });
}

/**
 * Pairs playable PYQ CBT mocks with matching PYQ PDF materials into unified cards.
 */
export function buildPyqCards({
  pyqMocks = [],
  pyqMaterials = [],
  questionCountMap = new Map(),
  fallbackSubjectLabel = '',
}) {
  const usedMaterialIds = new Set();
  const cards = [];

  const norm = (val) =>
    String(val || '')
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  for (const mock of pyqMocks) {
    const mockYear = Number(mock.year) || null;
    const mockShiftNorm = norm(mock.shift);
    const mockSubjNorm = norm(mock.subject_name);
    const mockTitleNorm = norm(mock.title);

    const matchedMat = (pyqMaterials ?? []).find((mat) => {
      if (usedMaterialIds.has(mat.id)) return false;
      const matYear = Number(mat.year) || null;
      if (mockYear && matYear && mockYear !== matYear) return false;
      const matShiftNorm = norm(mat.shift);
      const matSubjNorm = norm(mat.subject);
      const matTitleNorm = norm(mat.title);
      if (mockShiftNorm && matShiftNorm && mockShiftNorm === matShiftNorm) {
        return true;
      }
      if (
        mockSubjNorm &&
        matSubjNorm &&
        (matSubjNorm.includes(mockSubjNorm) || mockSubjNorm.includes(matSubjNorm))
      ) {
        return true;
      }
      return Boolean(matTitleNorm && mockTitleNorm && matTitleNorm === mockTitleNorm);
    });

    if (matchedMat) usedMaterialIds.add(matchedMat.id);

    const qCount =
      typeof mock.questionCount === 'number'
        ? mock.questionCount
        : questionCountMap.get(mock.id) ?? 0;
    const hasPdf = Boolean(matchedMat?.pdf_url && String(matchedMat.pdf_url).trim());

    cards.push({
      key: `mock-${mock.id}`,
      title: mock.title || matchedMat?.title || 'Previous Year Question Paper',
      year: mockYear || Number(matchedMat?.year) || null,
      shiftOrSubject:
        mock.shift ||
        mock.subject_name ||
        matchedMat?.shift ||
        matchedMat?.subject ||
        fallbackSubjectLabel,
      stageOrTag: matchedMat?.stage || 'Official PYQ Paper',
      questionCount: qCount,
      durationMinutes: Number(mock.duration_minutes) || 60,
      positiveMarks: Number(mock.positive_marks ?? 1),
      negativeMarks: Number(mock.negative_marks ?? 0),
      mockId: mock.id,
      pdfMaterialId: hasPdf ? matchedMat.id : null,
      isFree: mock.is_free !== false,
    });
  }

  for (const mat of pyqMaterials ?? []) {
    if (usedMaterialIds.has(mat.id)) continue;
    const hasPdf = Boolean(mat.pdf_url && String(mat.pdf_url).trim());
    if (!hasPdf) continue;

    cards.push({
      key: `mat-${mat.id}`,
      title: mat.title || 'Previous Year Paper PDF',
      year: Number(mat.year) || null,
      shiftOrSubject: mat.shift || mat.subject || fallbackSubjectLabel,
      stageOrTag: mat.stage || 'Official PYQ PDF',
      questionCount: 0,
      durationMinutes: null,
      positiveMarks: null,
      negativeMarks: null,
      mockId: null,
      pdfMaterialId: mat.id,
      isFree: mat.is_free !== false,
    });
  }

  return cards.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
}
