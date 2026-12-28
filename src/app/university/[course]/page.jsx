import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpenCheck, FileText } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import {
  canonicalSlug,
  formatSemesterSlug,
  getCachedUniversityExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { course } = await params;
  const { courses } = await getCachedUniversityExplorerData();
  const courseRow = courses.find((c) =>
    matchesSlug(c, course, [c.short_code, c.name])
  );
  if (!courseRow) {
    return { title: 'Course Not Found' };
  }
  const courseCode = courseRow.short_code || courseRow.name;
  const compactCode = String(courseCode).replace(/\./g, '');
  return {
    title: `${compactCode} Mock Tests`,
    description: `Browse ${courseRow.name} semester-wise MCQ mocks (even semesters) and expected theory Q&A (odd semesters) under NEP-2020.`,
  };
}

export default async function UniversityCoursePage({ params }) {
  const { course } = await params;
  const { courses, semesters, subjects } = await getCachedUniversityExplorerData();

  const courseRow = courses.find((c) =>
    matchesSlug(c, course, [c.short_code, c.name])
  );
  if (!courseRow) {
    notFound();
  }

  const courseSlug = canonicalSlug(
    courseRow.slug,
    courseRow.short_code || courseRow.name
  );
  const courseSemesters = semesters.filter((s) => s.course_id === courseRow.id);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'University', href: '/university' },
            { label: courseRow.short_code || courseRow.name },
          ]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            NEP-2020 Degree Program
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {courseRow.name} ({courseRow.short_code})
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Select a semester below. Odd semesters feature Expected Theory Q&amp;A, while Even semesters feature 50 unlocked MCQ mocks with zero negative marking.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courseSemesters.map((sem) => {
            const isEven = sem.semester_number % 2 === 0 || sem.exam_mode === 'mcq';
            const semSubjs = subjects.filter((s) => s.semester_id === sem.id);
            return (
              <Link
                key={sem.id}
                href={`/university/${courseSlug}/${formatSemesterSlug(sem.semester_number)}`}
                prefetch={false}
                className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#F3F8FF] px-2.5 py-1 text-xs font-bold text-[#0E1324]">
                      Semester {sem.semester_number}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isEven
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-orange-50 text-[#FF6B00]'
                      }`}
                    >
                      {isEven ? 'Even Sem: MCQ • 0 Negative' : 'Odd Sem: Theory Q&A'}
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                    {sem.title || `Semester ${sem.semester_number}`}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {semSubjs.length} Subjects Available
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    {isEven ? (
                      <BookOpenCheck className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-[#FF6B00]" />
                    )}
                    {isEven ? '50 MCQ Mocks / Subject' : 'Expected Theory Q&A'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#FF6B00]">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
