import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import UniversityExplorerClient from '@/components/UniversityExplorerClient';
import { createPublicClient } from '@/lib/supabase/public';
import { getUniversityExplorerData } from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'University Courses Explorer (NEP-2020) | ReeMock',
  description:
    'Explore B.A., B.Sc., B.C.A., B.Com., and B.B.A. semester-wise MCQ mocks and expected theory questions.',
};

export default async function UniversityExplorerPage({ searchParams }) {
  const [resolvedSearch, explorerData] = await Promise.all([
    searchParams,
    getUniversityExplorerData(createPublicClient()),
  ]);

  const {
    courses: rawCourses,
    semesters: rawSemesters,
    subjects: rawSubjects,
    theoryQuestions: rawTheory,
    slotsIndex,
  } = explorerData;

  const theoryBySubjectId = {};
  rawTheory.forEach((tq) => {
    const subjId = tq.university_subject_id || tq.subject_id;
    if (!subjId) return;
    if (!theoryBySubjectId[subjId]) {
      theoryBySubjectId[subjId] = [];
    }
    theoryBySubjectId[subjId].push(tq);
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
