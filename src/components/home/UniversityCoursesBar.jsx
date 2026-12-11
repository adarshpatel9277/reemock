'use client';

import Link from 'next/link';
import {
  BookOpen,
  Briefcase,
  ChevronDown,
  FlaskConical,
  GraduationCap,
  Landmark,
  Laptop,
} from 'lucide-react';

const DEFAULT_COURSES = [
  { slug: 'ba', name: 'B.A.', subtitle: 'Arts & Humanities', Icon: BookOpen },
  { slug: 'bsc', name: 'B.Sc.', subtitle: 'Science & Bio', Icon: FlaskConical },
  { slug: 'bca', name: 'B.C.A.', subtitle: 'Computer App.', Icon: Laptop },
  { slug: 'bcom', name: 'B.Com.', subtitle: 'Commerce & Tax', Icon: Landmark },
  { slug: 'bba', name: 'B.B.A.', subtitle: 'Management', Icon: Briefcase },
];

function getCourseIcon(slug) {
  const s = String(slug || '').toLowerCase();
  if (s === 'ba') return BookOpen;
  if (s === 'bsc') return FlaskConical;
  if (s === 'bca') return Laptop;
  if (s === 'bcom') return Landmark;
  if (s === 'bba') return Briefcase;
  return GraduationCap;
}

export default function UniversityCoursesBar({ courses = [] }) {
  const items =
    courses.length > 0
      ? courses.slice(0, 5).map((c) => ({
          slug: c.slug,
          name: c.name,
          subtitle: `${c.total_semesters || 6} Semesters`,
          Icon: getCourseIcon(c.slug),
        }))
      : DEFAULT_COURSES;

  return (
    <section className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_8px_30px_rgba(14,19,36,0.04)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
          <div className="shrink-0 lg:w-44 lg:border-r lg:border-[#E2E8F0] lg:pr-5">
            <h2 className="text-base font-bold leading-snug text-[#0E1324]">
              University Courses
            </h2>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              BA · B.Sc · BCA · NEP
            </p>
          </div>

          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1 lg:grid lg:flex-1 lg:grid-cols-6 lg:overflow-visible lg:pb-0">
            {items.map((course) => {
              const Icon = course.Icon;
              return (
                <Link
                  key={course.slug}
                  href={`/university?course=${encodeURIComponent(course.slug)}`}
                  prefetch={true}
                  className="group flex min-w-[104px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-center transition hover:border-[#FF6B00]/70 hover:bg-[#FFF7ED]/50 hover:shadow-xs lg:min-w-0"
                >
                  <Icon className="h-5 w-5 text-[#0E1324] transition group-hover:text-[#FF6B00]" />
                  <span className="text-xs font-bold text-[#0E1324]">
                    {course.name}
                  </span>
                </Link>
              );
            })}

            <Link
              href="/university"
              prefetch={true}
              className="group flex min-w-[104px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F3F8FF] px-3 py-3 text-center text-[#0E1324] transition hover:border-[#FF6B00] hover:bg-[#FFF7ED] lg:min-w-0"
            >
              <GraduationCap className="h-5 w-5 text-[#0E1324] transition group-hover:text-[#FF6B00]" />
              <span className="inline-flex items-center gap-1 text-xs font-bold">
                <span>More</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#FF6B00]" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
