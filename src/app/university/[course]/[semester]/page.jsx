import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getUniversityExplorerData, toSlug } from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export default async function UniversitySemesterPage({ params }) {
  const [{ course, semester }, supabase] = await Promise.all([params, createClient()]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const { courses, semesters, subjects } = await getUniversityExplorerData(db);

  const courseRow = courses.find((c) => c.slug === course);
  if (!courseRow) notFound();

  const semNum = Number(String(semester).replace(/^semester-/, ''));
  const semRow = semesters.find(
    (s) => s.course_id === courseRow.id && s.semester_number === semNum
  );
  if (!semRow) notFound();

  const isEven = semRow.semester_number % 2 === 0 || semRow.exam_mode === 'mcq';
  const semSubjects = subjects.filter((s) => s.semester_id === semRow.id);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'University', href: '/university' },
            { label: courseRow.short_code || courseRow.name, href: `/university/${courseRow.slug}` },
            { label: `Semester ${semRow.semester_number}` },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0E1324] border border-[#E2E8F0]">
              {courseRow.short_code}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                isEven ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-[#FF6B00]'
              }`}
            >
              {isEven ? 'Even Sem: MCQ • 0 Negative' : 'Odd Sem: Theory Q&A'}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {courseRow.name} — Semester {semRow.semester_number}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Choose a subject below to access {isEven ? '50 unlocked MCQ slots' : 'Expected Theory Questions & Answers'}.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {semSubjects.map((subj) => {
            const subjSlug = subj.slug || toSlug(subj.name);
            return (
              <Link
                key={subj.id}
                href={`/university/${courseRow.slug}/semester-${semRow.semester_number}/${subjSlug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-[#F3F8FF] p-2 text-[#0E1324]">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {isEven ? '50 Slots Open' : 'Theory Q&A'}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-[#0E1324] group-hover:text-[#FF6B00]">
                    {subj.name}
                  </h2>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#FF6B00]">
                  <span>{isEven ? 'Open 50 MCQ Slots' : 'View Theory Q&A'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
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
