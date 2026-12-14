import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getCompetitiveExplorerData } from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export default async function ExamCategoryPage({ params }) {
  const [{ category }, supabase] = await Promise.all([params, createClient()]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const { categories, exams, subjects, mocks } = await getCompetitiveExplorerData(db);

  const catRow = categories.find((c) => c.slug === category);
  if (!catRow) {
    const legacyExam = exams.find((e) => e.slug === category);
    if (legacyExam) {
      const parentCat = categories.find((c) => c.id === legacyExam.category_id);
      if (parentCat?.slug) {
        redirect(`/exams/${parentCat.slug}/${legacyExam.slug}`);
      }
    }
    notFound();
  }

  const categoryExams = exams.filter((e) => e.category_id === catRow.id);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: catRow.name },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            Exam Category
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {catRow.name} Examinations
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Select an exam below to explore subjects, full-length mocks, and 50 unlocked practice slots per subject.
          </p>
        </div>

        {categoryExams.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categoryExams.map((exam) => {
              const examSubjs = subjects.filter((s) => s.exam_id === exam.id);
              const examMocks = mocks.filter((m) => m.exam_id === exam.id);
              return (
                <Link
                  key={exam.id}
                  href={`/exams/${catRow.slug}/${exam.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#F3F8FF] px-2.5 py-1 text-xs font-bold text-[#0E1324]">
                        {catRow.name}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {examMocks.length} Mocks
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                      {exam.name}
                    </h2>
                    {exam.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {exam.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[#FF6B00]" />
                      {examSubjs.length > 0 ? `${examSubjs.length} Subjects` : 'All Subjects'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#FF6B00]">
                      Explore <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-[#0E1324]">
              No active exams found in {catRow.name} yet.
            </p>
            <Link
              href="/exams"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#EA580C]"
            >
              Browse All Categories
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
