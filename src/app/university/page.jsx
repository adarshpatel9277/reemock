import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import UniversityExplorerClient from '@/components/UniversityExplorerClient';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  buildUniversitySlotsIndex,
  getQuestionCountsByTestId,
} from '@/lib/catalogData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'University Courses Explorer (NEP-2020) | ReeMock',
  description:
    'Explore B.A., B.Sc., B.C.A., B.Com., and B.B.A. semester-wise MCQ mocks and expected theory questions.',
};

export default async function UniversityExplorerPage({ searchParams }) {
  const [resolvedSearch, supabase] = await Promise.all([
    searchParams,
    createClient(),
  ]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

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

  const rawCourses = courseRes.data ?? [];
  const rawSemesters = semRes.data ?? [];
  const rawSubjects = subjRes.data ?? [];
  const rawTheory = theoryRes.data ?? [];
  const rawMocks = mocksRes.data ?? [];

  const questionCountMap = await getQuestionCountsByTestId(
    db,
    rawMocks.map((m) => m.id)
  );
  const slotsIndex = buildUniversitySlotsIndex(rawMocks, questionCountMap);

  const theoryBySubjectId = {};
  rawTheory.forEach((tq) => {
    if (!theoryBySubjectId[tq.university_subject_id]) {
      theoryBySubjectId[tq.university_subject_id] = [];
    }
    theoryBySubjectId[tq.university_subject_id].push(tq);
  });

  const subjectsBySemId = new Map();
  rawSubjects.forEach((s) => {
    if (!subjectsBySemId.has(s.semester_id)) subjectsBySemId.set(s.semester_id, []);
    subjectsBySemId.get(s.semester_id).push(s);
  });

  const semsByCourseId = new Map();
  rawSemesters.forEach((sem) => {
    const enriched = {
      ...sem,
      subjects: subjectsBySemId.get(sem.id) ?? [],
    };
    if (!semsByCourseId.has(sem.course_id)) semsByCourseId.set(sem.course_id, []);
    semsByCourseId.get(sem.course_id).push(enriched);
  });

  const courses = rawCourses.map((c) => ({
    ...c,
    semesters: semsByCourseId.get(c.id) ?? [],
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <UniversityExplorerClient
          courses={courses}
          slotsIndex={slotsIndex}
          theoryBySubjectId={theoryBySubjectId}
          initialCourseSlug={String(resolvedSearch?.course || '').trim()}
          initialSemesterNumber={String(resolvedSearch?.sem || '').trim()}
          initialSubjectSlug={String(resolvedSearch?.subject || '').trim()}
        />
      </main>
      <Footer />
    </div>
  );
}
