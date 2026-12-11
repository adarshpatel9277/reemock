import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  buildUniversitySlotsIndex,
  getQuestionCountsByTestId,
} from '@/lib/catalogData';
import AdminUniversityClient from '@/components/AdminUniversityClient';

export const dynamic = 'force-dynamic';

export default async function AdminUniversityPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [courseRes, semRes, subjRes, theoryRes, mocksRes] = await Promise.all([
    db
      .from('university_courses')
      .select('id, name, slug, short_code, duration_years, total_semesters, sort_order, is_active')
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
      .not('university_subject_id', 'is', null),
  ]);

  const rawCourses = courseRes.data ?? [];
  const rawSemesters = semRes.data ?? [];
  const rawSubjects = subjRes.data ?? [];
  const rawTheory = theoryRes.data ?? [];
  const rawMocks = mocksRes.data ?? [];

  const qCounts = await getQuestionCountsByTestId(
    db,
    rawMocks.map((m) => m.id)
  );
  const initialSlotsIndex = buildUniversitySlotsIndex(rawMocks, qCounts);

  const theoryBySubjectId = {};
  rawTheory.forEach((tq) => {
    if (!theoryBySubjectId[tq.university_subject_id]) {
      theoryBySubjectId[tq.university_subject_id] = [];
    }
    theoryBySubjectId[tq.university_subject_id].push(tq);
  });

  const subjBySem = new Map();
  rawSubjects.forEach((s) => {
    if (!subjBySem.has(s.semester_id)) subjBySem.set(s.semester_id, []);
    subjBySem.get(s.semester_id).push(s);
  });

  const semByCourse = new Map();
  rawSemesters.forEach((sem) => {
    if (!semByCourse.has(sem.course_id)) semByCourse.set(sem.course_id, []);
    semByCourse.get(sem.course_id).push({
      ...sem,
      subjects: subjBySem.get(sem.id) ?? [],
    });
  });

  const courses = rawCourses.map((c) => ({
    ...c,
    semesters: semByCourse.get(c.id) ?? [],
  }));

  return (
    <AdminUniversityClient
      initialCourses={courses}
      initialSlotsIndex={initialSlotsIndex}
      initialTheoryBySubjectId={theoryBySubjectId}
    />
  );
}
