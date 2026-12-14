import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen, Clock, Play } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getCompetitiveExplorerData, toSlug } from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export default async function ExamDetailExplorerPage({ params }) {
  const [{ category, exam }, supabase] = await Promise.all([params, createClient()]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const { categories, exams, subjects, mocks, questionCountMap } =
    await getCompetitiveExplorerData(db);

  const catRow = categories.find((c) => c.slug === category);
  const examRow = exams.find((e) => e.slug === exam && (!catRow || e.category_id === catRow.id));
  if (!catRow || !examRow) {
    notFound();
  }

  const examSubjects = subjects.filter((s) => s.exam_id === examRow.id);
  const typeRank = { full_mock: 0, sectional: 1, pyq_mock: 2, topic: 3 };
  const examMocks = mocks
    .filter((m) => m.exam_id === examRow.id)
    .sort((a, b) => (typeRank[a.test_type] ?? 4) - (typeRank[b.test_type] ?? 4));

  const curatedMocks = examMocks.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: catRow.name, href: `/exams/${catRow.slug}` },
            { label: examRow.name },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#FF6B00]">
                {catRow.name}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                {examRow.name}
              </h1>
              {examRow.description && (
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                  {examRow.description}
                </p>
              )}
            </div>
            <Link
              href={`/mocks?exam=${examRow.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
            >
              <span>All {examRow.name} Tests</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Subjects */}
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Subjects &amp; 50 Unlocked Practice Slots
          </h2>
          {examSubjects.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {examSubjects.map((subj) => {
                const subjSlug = subj.slug || toSlug(subj.name);
                return (
                  <Link
                    key={subj.id}
                    href={`/exams/${catRow.slug}/${examRow.slug}/${subjSlug}`}
                    className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-[#F3F8FF] p-2 text-[#0E1324]">
                          <BookOpen className="h-4 w-4" />
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          50 Slots Open
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-[#0E1324] group-hover:text-[#FF6B00]">
                        {subj.name}
                      </h3>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span>
                        {subj.question_count ? `${subj.question_count} Qs Pattern` : 'Subject Practice'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#FF6B00]">
                        Open Slots <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-sm text-slate-600">
              Subjects are being organized for {examRow.name}. You can still practice all available mocks below.
            </div>
          )}
        </section>

        {/* Curated Mocks */}
        <section className="mt-10">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#0E1324]">
              Curated {examRow.name} Mock Tests
            </h2>
            {examMocks.length > 6 && (
              <Link
                href={`/mocks?exam=${examRow.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline"
              >
                <span>View All ({examMocks.length})</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {curatedMocks.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {curatedMocks.map((test) => {
                const qCount = questionCountMap.get(test.id) || 0;
                return (
                  <div
                    key={test.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00]/60"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-700">
                          {test.is_free ? 'FREE' : 'UNLOCKED'}
                        </span>
                        <span className="text-[11px] font-semibold uppercase text-slate-400">
                          {(test.test_type || 'full_mock').replace(/_/g, ' ')}
                        </span>
                      </div>
                      <h3 className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#0E1324]">
                        {test.title}
                      </h3>
                      <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                          {test.duration_minutes} min
                        </span>
                        <span>{qCount > 0 ? `${qCount} Qs` : `+${test.positive_marks}/-${test.negative_marks}`}</span>
                      </div>
                    </div>
                    <Link
                      href={`/test/${test.id}`}
                      className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Start Test</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-sm text-slate-600">
              No published mocks for {examRow.name} yet.
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
