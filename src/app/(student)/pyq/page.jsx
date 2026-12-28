import PyqLibraryClient from '@/components/PyqLibraryClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';
import {
  getCachedPyqMocks,
  getExams,
  getSiteSettings,
  getUniversityCourses,
} from '@/lib/cachedData';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { getCategoryPassKey, getCoursePassKey } from '@/lib/pass-access';
import { withTimeout } from '@/lib/async';

export const revalidate = 3600;

export default async function PyqPage({ searchParams }) {
  const [resolvedSearch, settings] = await Promise.all([
    searchParams.catch?.(() => ({})) ?? Promise.resolve(searchParams || {}),
    getSiteSettings(),
  ]);

  if (settings?.feature_flags?.pyq_library_enabled === false) {
    return <FeatureDisabledNotice title="PYQ Library" />;
  }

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

  const [rawPyqs, examsData, coursesData] = await Promise.all([
    getCachedPyqMocks(),
    getExams(),
    getUniversityCourses(),
  ]);

  const papers = rawPyqs.map((test) => {
    const embeddedCourse =
      test?.university_subjects?.university_semesters?.university_courses || null;
    const semNum =
      test?.university_subjects?.university_semesters?.semester_number || null;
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
