import {
  buildCompetitiveSlotsIndex,
  buildUniversitySlotsIndex,
  getQuestionCountsByTestId,
} from '@/lib/catalogData';

export function toSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getCompetitiveExplorerData(db) {
  const [catRes, examRes, subjRes, mocksRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select(
        'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json'
      )
      .eq('is_active', true)
      .order('name', { ascending: true }),
    db
      .from('exam_subjects')
      .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
      .order('sort_order', { ascending: true }),
    db
      .from('mock_tests')
      .select(
        'id, exam_id, exam_subject_id, university_subject_id, slot_number, title, test_type, subject_name, duration_minutes, positive_marks, negative_marks, is_free, is_published'
      )
      .eq('is_published', true)
      .is('university_subject_id', null)
      .not('exam_id', 'is', null),
  ]);

  const categories = catRes.data ?? [];
  const exams = examRes.data ?? [];
  const subjects = subjRes.data ?? [];
  const mocks = mocksRes.data ?? [];

  const testIds = mocks.map((m) => m.id);
  const questionCountMap = await getQuestionCountsByTestId(db, testIds);
  const slotsIndex = buildCompetitiveSlotsIndex(mocks, subjects, questionCountMap);

  return { categories, exams, subjects, mocks, questionCountMap, slotsIndex };
}

export async function getUniversityExplorerData(db) {
  const [courseRes, semRes, subjRes, theoryRes, mocksRes] = await Promise.all([
    db
      .from('university_courses')
      .select('id, name, slug, short_code, duration_years, total_semesters, sort_order, is_active')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    db
      .from('university_semesters')
      .select('id, course_id, semester_number, exam_mode, title')
      .order('semester_number', { ascending: true }),
    db
      .from('university_subjects')
      .select('id, semester_id, name, slug, sort_order')
      .order('sort_order', { ascending: true }),
    db
      .from('university_theory_questions')
      .select('*')
      .order('sort_order', { ascending: true }),
    db
      .from('mock_tests')
      .select(
        'id, university_subject_id, slot_number, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, is_published'
      )
      .eq('is_published', true)
      .not('university_subject_id', 'is', null),
  ]);

  const courses = courseRes.data ?? [];
  const semesters = semRes.data ?? [];
  const subjects = subjRes.data ?? [];
  const theoryQuestions = theoryRes.data ?? [];
  const mocks = mocksRes.data ?? [];

  const questionCountMap = await getQuestionCountsByTestId(
    db,
    mocks.map((m) => m.id)
  );
  const slotsIndex = buildUniversitySlotsIndex(mocks, questionCountMap);

  return { courses, semesters, subjects, theoryQuestions, mocks, questionCountMap, slotsIndex };
}
