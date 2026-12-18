import { redirect } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import UniversityExplorerClient from '@/components/UniversityExplorerClient';
import {
  canonicalSlug,
  formatSemesterSlug,
  getCachedUniversityExplorerData,
  matchesSlug,
  parseSemesterNumber,
  toSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'University Courses Explorer (NEP-2020) | ReeMock',
  description:
    'Explore B.A., B.Sc., B.C.A., B.Com., and B.B.A. semester-wise MCQ mocks and expected theory questions.',
};

function firstParam(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || '').trim();
}

export default async function UniversityExplorerPage({ searchParams }) {
  const [resolvedSearch, explorerData] = await Promise.all([
    searchParams,
    getCachedUniversityExplorerData(),
  ]);

  const { courses: rawCourses, semesters: rawSemesters, subjects: rawSubjects } =
    explorerData;

  const rawCourse = firstParam(resolvedSearch?.course);
  const rawSem = firstParam(resolvedSearch?.sem || resolvedSearch?.semester);
  const rawSubject = firstParam(resolvedSearch?.subject);

  if (rawCourse) {
    const courseRow = rawCourses.find((c) =>
      matchesSlug(c, rawCourse, [c.short_code, c.name])
    );
    const courseSlug = courseRow
      ? canonicalSlug(courseRow.slug, courseRow.short_code || courseRow.name)
      : toSlug(rawCourse);

    if (courseSlug) {
      let targetPath = `/university/${courseSlug}`;
      const semNum = rawSem ? parseSemesterNumber(rawSem) : null;

      if (semNum) {
        targetPath += `/${formatSemesterSlug(semNum)}`;
        const semRow = courseRow
          ? rawSemesters.find(
              (s) => s.course_id === courseRow.id && s.semester_number === semNum
            )
          : null;

        if (rawSubject) {
          const subjRow = semRow
            ? rawSubjects.find(
                (s) =>
                  s.semester_id === semRow.id &&
                  matchesSlug(s, rawSubject, [s.name])
              )
            : null;
          const subjSlug = subjRow
            ? canonicalSlug(subjRow.slug, subjRow.name)
            : toSlug(rawSubject);
          if (subjSlug) targetPath += `/${subjSlug}`;
        }
      }

      redirect(targetPath);
    }
  }

  const semCountByCourse = new Map();
  rawSemesters.forEach((sem) => {
    semCountByCourse.set(
      sem.course_id,
      (semCountByCourse.get(sem.course_id) || 0) + 1
    );
  });

  const courses = rawCourses.map((c) => ({
    ...c,
    semesterCount: semCountByCourse.get(c.id) || c.total_semesters || 6,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <UniversityExplorerClient courses={courses} />
      </main>
      <Footer />
    </div>
  );
}
