import Link from 'next/link';
import {
  BookOpen,
  Briefcase,
  ChevronRight,
  FlaskConical,
  GraduationCap,
  Landmark,
  Laptop,
} from 'lucide-react';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';

function toCourseSlug(course) {
  const raw = course?.slug || course?.short_code || course?.name || '';
  return String(raw)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCourseIcon(slug) {
  const s = String(slug || '').toLowerCase();
  if (s === 'ba') return BookOpen;
  if (s === 'bsc') return FlaskConical;
  if (s === 'bca') return Laptop;
  if (s === 'bcom') return Landmark;
  if (s === 'bba') return Briefcase;
  return GraduationCap;
}

export default function UniversityExplorerClient({ courses = [] }) {
  return (
    <div className="space-y-6">
      <ExplorerBreadcrumb items={[{ label: 'University' }]} />

      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <GraduationCap className="h-3.5 w-3.5" />
              NEP-2020 3-Year University Semester Explorer
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              Choose Your University Course
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Even Semesters follow MCQ Pattern (75–100 Qs, 0 Negative). Odd Semesters follow Theory Pattern.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[#E2E8F0] bg-[#F3F8FF] px-3 py-1.5 text-xs font-bold text-[#0E1324]">
              Even Sem: MCQ · 0 Negative
            </span>
            <span className="rounded-md border border-[#E2E8F0] bg-[#FFF7ED] px-3 py-1.5 text-xs font-bold text-[#FF6B00]">
              Odd Sem: Theory Q&amp;A
            </span>
          </div>
        </div>
      </div>

      {courses.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {courses.map((course) => {
            const slug = toCourseSlug(course);
            const Icon = getCourseIcon(slug);

            return (
              <Link
                key={course.id}
                href={`/university/${slug}`}
                prefetch={false}
                className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition hover:border-[#FF6B00]/70 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] transition-colors group-hover:border-[#FF6B00]/40 group-hover:bg-[#FFF7ED] group-hover:text-[#FF6B00]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md bg-[#F3F8FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0E1324]">
                      {course.semesterCount || course.total_semesters || 6} Sem
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                    {course.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {course.duration_years || 3}-Year NEP-2020 Degree
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                  <span>Select Semester</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white p-10 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-[#0E1324]">
            No university courses are available right now.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Courses will appear here once published in Admin Studio.
          </p>
        </div>
      )}
    </div>
  );
}
