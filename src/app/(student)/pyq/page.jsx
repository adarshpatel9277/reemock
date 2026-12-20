import PyqLibraryClient from '@/components/PyqLibraryClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';
import { getSiteSettings } from '@/lib/siteSettings';
import { createPublicClient } from '@/lib/supabase/public';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { getCategoryPassKey, getCoursePassKey } from '@/lib/pass-access';
import { withTimeout } from '@/lib/async';

export const dynamic = 'force-dynamic';

const PYQ_SELECT_FULL =
  'id, exam_id, batch_id, university_subject_id, subject_name, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(id, name, slug, exam_categories(slug)), university_subjects(id, name, slug, university_semesters(semester_number, university_courses(id, name, short_code, slug))), mock_test_questions(count)';

const PYQ_SELECT_PLAIN =
  'id, exam_id, batch_id, university_subject_id, subject_name, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(id, name, slug, exam_categories(slug))';

async function fetchPyqMocksSafely(db) {
  if (!db) return [];

  try {
    const richRes = await withTimeout(
      db
        .from('mock_tests')
        .select(PYQ_SELECT_FULL)
        .eq('is_published', true)
        .or('test_type.eq.pyq_mock,year.not.is.null')
        .order('year', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false }),
      8000,
      { data: null, error: { message: 'Timed out' } }
    );
    if (!richRes?.error && Array.isArray(richRes?.data)) {
      return richRes.data;
    }
  } catch {
    // Fall back to plain query below
  }

  try {
    const plainRes = await withTimeout(
      db
        .from('mock_tests')
        .select(PYQ_SELECT_PLAIN)
        .eq('is_published', true)
        .or('test_type.eq.pyq_mock,year.not.is.null')
        .order('year', { ascending: false, nullsFirst: false }),
      8000,
      { data: [], error: null }
    );
    return Array.isArray(plainRes?.data) ? plainRes.data : [];
  } catch {
    return [];
  }
}

export default async function PyqPage({ searchParams }) {
  const [resolvedSearch, settings] = await Promise.all([
    searchParams.catch?.(() => ({})) ?? Promise.resolve(searchParams || {}),
    getSiteSettings().catch(() => ({})),
  ]);

  if (settings?.feature_flags?.pyq_library_enabled === false) {
    return <FeatureDisabledNotice title="PYQ Library" />;
  }

  const publicDb = createPublicClient();
  let activeEnrollments = [];

  try {
    const user = await getCachedUser();
    if (user?.id) {
      const supabase = await createClient();
      const enrolled = await withTimeout(
        getActiveEnrollments(supabase, user.id),
        4000,
        []
      );
      if (Array.isArray(enrolled)) activeEnrollments = enrolled;
    }
  } catch {
    activeEnrollments = [];
  }

  const [pyqSettled, examsSettled, coursesSettled] = await Promise.allSettled([
    fetchPyqMocksSafely(publicDb),
    publicDb
      ? withTimeout(
          publicDb
            .from('exams')
            .select('id, name, slug')
            .eq('is_active', true)
            .order('name', { ascending: true }),
          6000,
          { data: [], error: null }
        )
      : Promise.resolve({ data: [], error: null }),
    publicDb
      ? withTimeout(
          publicDb
            .from('university_courses')
            .select('id, name, short_code, slug')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
          6000,
          { data: [], error: null }
        )
      : Promise.resolve({ data: [], error: null }),
  ]);

  const rawPyqs =
    pyqSettled.status === 'fulfilled' && Array.isArray(pyqSettled.value)
      ? pyqSettled.value
      : [];
  const examsData =
    examsSettled.status === 'fulfilled' && !examsSettled.value?.error
      ? examsSettled.value?.data ?? []
      : [];
  const coursesData =
    coursesSettled.status === 'fulfilled' && !coursesSettled.value?.error
      ? coursesSettled.value?.data ?? []
      : [];

  const papers = rawPyqs.map((test) => {
    const embeddedCourse =
      test?.university_subjects?.university_semesters?.university_courses || null;
    const semNum = test?.university_subjects?.university_semesters?.semester_number || null;
    const courseLabel =
      embeddedCourse?.short_code || embeddedCourse?.name || '';
    const examLabel = test?.exams?.name || '';
    const isUniversity = Boolean(test.university_subject_id || embeddedCourse);

    const groupKey = isUniversity
      ? `course:${embeddedCourse?.slug || courseLabel || 'university'}`
      : `exam:${test.exam_id || examLabel || 'general'}`;
    const groupLabel = isUniversity
      ? courseLabel || 'University PYQ'
      : examLabel || 'Competitive Exam';
    const subBadge =
      isUniversity && semNum
        ? `Sem ${semNum}${test?.university_subjects?.name ? ` • ${test.university_subjects.name}` : ''}`
        : test.shift || test.subject_name || '';

    const qCount = Array.isArray(test.mock_test_questions)
      ? Number(test.mock_test_questions[0]?.count ?? 0)
      : 0;

    const requiredPassKey = isUniversity
      ? getCoursePassKey(embeddedCourse?.slug || courseLabel)
      : getCategoryPassKey(test?.exams?.exam_categories?.slug);

    return {
      id: test.id,
      title: test.title || 'Previous Year Question Paper',
      year: test.year ? Number(test.year) : null,
      shift: test.shift || '',
      subjectName: test.university_subjects?.name || test.subject_name || '',
      subBadge,
      groupKey,
      groupLabel,
      groupType: isUniversity ? 'course' : 'exam',
      requiredPassKey,
      targetTitle: `${groupLabel} PYQ`,
      durationMinutes: Number(test.duration_minutes) || 60,
      positiveMarks: Number(test.positive_marks ?? 1),
      negativeMarks: Number(test.negative_marks ?? 0),
      questionCount: qCount,
      isFree: test.is_free !== false,
      unlocked: hasContentAccess(activeEnrollments, {
        is_free: test.is_free,
        batch_id: test.batch_id,
      }),
      searchText: [
        test.title,
        examLabel,
        courseLabel,
        embeddedCourse?.name,
        semNum ? `Sem ${semNum} Semester ${semNum}` : '',
        test.university_subjects?.name,
        test.subject_name,
        test.shift,
        test.year,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    };
  });

  const groupMap = new Map();
  for (const p of papers) {
    if (!groupMap.has(p.groupKey)) {
      groupMap.set(p.groupKey, {
        key: p.groupKey,
        label: p.groupLabel,
        type: p.groupType,
        count: 0,
      });
    }
    groupMap.get(p.groupKey).count += 1;
  }

  for (const ex of examsData) {
    const key = `exam:${ex.id}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, { key, label: ex.name, type: 'exam', count: 0 });
    }
  }
  for (const c of coursesData) {
    const key = `course:${c.slug || c.short_code || c.name}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        key,
        label: c.short_code || c.name,
        type: 'course',
        count: 0,
      });
    }
  }

  const filterGroups = Array.from(groupMap.values());
  const availableYears = Array.from(
    new Set(papers.map((p) => p.year).filter(Boolean))
  ).sort((a, b) => b - a);

  return (
    <PyqLibraryClient
      papers={papers}
      filterGroups={filterGroups}
      availableYears={availableYears}
      initialQuery={String(resolvedSearch?.q || '').trim()}
      initialYear={String(resolvedSearch?.year || 'all').trim() || 'all'}
    />
  );
}
