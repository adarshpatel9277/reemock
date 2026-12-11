import Link from 'next/link';
import { Clock, Layers, Play } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { buildQuestionExamLookup, fetchAllPaginated } from '@/lib/questionSharing';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export default async function SectionalTestsPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [testsRes, questionsRes, lookup] = await Promise.all([
    db
      .from('mock_tests')
      .select('id, title, subject_name, test_type, duration_minutes, positive_marks, negative_marks, is_free, exams(id, name)')
      .eq('is_published', true)
      .is('university_subject_id', null)
      .eq('test_type', 'sectional')
      .order('created_at', { ascending: false }),
    fetchAllPaginated((from, to) =>
      db.from('questions').select('id, section_name').range(from, to)
    ),
    buildQuestionExamLookup(db),
  ]);

  const sectionalTests = testsRes.data ?? [];
  const groupedTests = new Map();
  sectionalTests.forEach((t) => {
    const subj = t.subject_name || t.exams?.name || 'General Practice';
    if (!groupedTests.has(subj)) groupedTests.set(subj, []);
    groupedTests.get(subj).push(t);
  });

  // Also count bank questions per Subject from shared question pool (#17)
  const subjectCounts = new Map();
  (questionsRes.data ?? []).forEach((q) => {
    const sec = q.section_name || 'General';
    subjectCounts.set(sec, (subjectCounts.get(sec) || 0) + 1);
  });
  const sharedSubjects = Array.from(subjectCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
            <Layers className="h-3.5 w-3.5" />
            Subject-Focused Preparation
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Sectional Tests &amp; Subject Drills
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Strengthen individual subjects like Maths, Reasoning, General
            Awareness, and English one section at a time.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/mocks"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            All Mocks
          </Link>
          <Link
            href="/tests/topic-wise"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            Topic-Wise Tests →
          </Link>
        </div>
      </div>

      {/* Auto-Grouped Subject Drill Cards from Shared Bank (#17) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Instant Subject Drills ({lookup.totalMappings} Exam Mappings)
          </h2>
        </div>
        {sharedSubjects.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sharedSubjects.map(([subjectName, qCount]) => (
              <div
                key={subjectName}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
              >
                <div>
                  <span className="rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                    Subject Drill
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                    {subjectName}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {qCount} shared practice questions ready
                  </p>
                </div>
                <Link
                  href={`/practice?section=${encodeURIComponent(subjectName)}&count=20`}
                  className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Practice 20 Qs Now</span>
                </Link>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Published Formal Sectional Mock Tests */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Published Sectional Mock Tests ({sectionalTests.length})
        </h2>
        {sectionalTests.length > 0 ? (
          <div className="space-y-6">
            {Array.from(groupedTests.entries()).map(([groupName, items]) => (
              <div key={groupName} className="space-y-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                  {groupName}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((t) => (
                    <div
                      key={t.id}
                      className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
                    >
                      <div>
                        <h4 className="text-base font-bold text-[#0E1324]">
                          {t.title}
                        </h4>
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                          {t.duration_minutes} mins • +{t.positive_marks} / -
                          {t.negative_marks}
                        </p>
                      </div>
                      <Link
                        href={`/test/${t.id}`}
                        className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#FF6B00]"
                      >
                        Start Sectional Test →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <EmptyStateGraphic className="mx-auto h-28 w-40" />
            <p className="mt-2 text-sm font-bold text-[#0E1324]">
              Use Any Instant Subject Drill Above
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dedicated scheduled sectional mocks appear here as soon as
              published.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
